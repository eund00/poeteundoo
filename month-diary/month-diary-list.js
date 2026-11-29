"use strict";

const SUPABASE_URL = "https://jxyucxgpdlfidzwizski.supabase.co";
const SUPABASE_KEY = "sb_publishable_hhdmoi0xScMatNS8Nb9ZVA_FG-DQoG-";

function getSafeImageURL(value) {
  if (!value) return null;

  try {
    const url = new URL(value, window.location.href);
    return ["http:", "https:"].includes(url.protocol) ? url.href : null;
  } catch {
    return null;
  }
}

function getDiaryExcerpt(diary) {
  const savedExcerpt = diary.card_excerpt?.trim();
  if (savedExcerpt) return savedExcerpt;

  const content = document.createElement("div");
  content.innerHTML = DOMPurify.sanitize(diary.body_html || "", {
    USE_PROFILES: { html: true },
  });
  const text = content.textContent.trim().replace(/\s+/g, " ");
  return text
    ? `${text.slice(0, 120)}${text.length > 120 ? "…" : ""}`
    : "사진과 함께한 한 달의 기록이에요.";
}

function createDiaryCard(diary) {
  const item = document.createElement("li");
  item.className = "month-diary-archive__item";

  const link = document.createElement("a");
  link.className = "month-diary-archive__link";
  link.href = `month-diary-detail.html?id=${encodeURIComponent(diary.id)}`;

  const imageURL = getSafeImageURL(diary.background_image?.trim());
  if (imageURL) {
    const image = document.createElement("img");
    image.className = "month-diary-archive__background";
    image.src = imageURL;
    image.alt = "";
    image.loading = "lazy";
    image.draggable = false;
    link.appendChild(image);
  }

  const excerpt = document.createElement("p");
  excerpt.className = "month-diary-archive__excerpt";
  excerpt.textContent = getDiaryExcerpt(diary);

  const title = document.createElement("h2");
  title.className = "month-diary-archive__title";
  title.textContent = diary.title || "제목 없는 소식지";

  link.append(excerpt, title);
  item.appendChild(link);
  return item;
}

async function loadMonthDiaryArchive() {
  const diaryList = document.getElementById("month-diary-list");
  const diaryCount = document.getElementById("month-diary-count");
  const pagination = document.getElementById("month-diary-pagination");
  if (!diaryList || !diaryCount || !pagination) return;

  try {
    const db = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);
    const { data: diaries, error } = await db
      .from("month_diaries")
      .select(
        "id, title, diary_date, body_html, background_image, card_excerpt",
      )
      .eq("is_published", true)
      .order("diary_date", { ascending: false })
      .order("id", { ascending: false });

    if (error) throw error;
    if (!Array.isArray(diaries)) {
      throw new Error("월간 소식지 데이터 형식이 올바르지 않습니다.");
    }

    diaryCount.textContent = `${diaries.length}개의 소식`;

    if (diaries.length === 0) {
      const message = document.createElement("li");
      message.className = "month-diary-archive__message";
      message.textContent = "아직 등록된 소식지가 없습니다.";
      diaryList.replaceChildren(message);
      pagination.replaceChildren();
      return;
    }

    const itemsPerPage = 5;
    let currentPage = 1;
    let firstPageHeight = null;

    function renderPage() {
      const totalPages = Math.ceil(diaries.length / itemsPerPage);
      const startIndex = (currentPage - 1) * itemsPerPage;
      const listFragment = document.createDocumentFragment();

      diaries.slice(startIndex, startIndex + itemsPerPage).forEach((diary) => {
        listFragment.appendChild(createDiaryCard(diary));
      });
      diaryList.replaceChildren(listFragment);

      if (currentPage === 1 && totalPages > 1 && firstPageHeight === null) {
        firstPageHeight = diaryList.getBoundingClientRect().height;
        diaryList.style.minHeight = `${firstPageHeight}px`;
      }

      const paginationFragment = document.createDocumentFragment();
      if (totalPages > 1) {
        const previousButton = document.createElement("button");
        previousButton.type = "button";
        previousButton.className = "month-diary-archive__page-button";
        previousButton.dataset.page = String(currentPage - 1);
        previousButton.setAttribute("aria-label", "이전 페이지");
        previousButton.textContent = "‹";
        previousButton.disabled = currentPage === 1;
        paginationFragment.appendChild(previousButton);

        for (let page = 1; page <= totalPages; page += 1) {
          const pageButton = document.createElement("button");
          pageButton.type = "button";
          pageButton.className = "month-diary-archive__page-button";
          pageButton.dataset.page = String(page);
          pageButton.textContent = String(page);

          if (page === currentPage) {
            pageButton.classList.add("active");
            pageButton.setAttribute("aria-current", "page");
          }

          paginationFragment.appendChild(pageButton);
        }

        const nextButton = document.createElement("button");
        nextButton.type = "button";
        nextButton.className = "month-diary-archive__page-button";
        nextButton.dataset.page = String(currentPage + 1);
        nextButton.setAttribute("aria-label", "다음 페이지");
        nextButton.textContent = "›";
        nextButton.disabled = currentPage === totalPages;
        paginationFragment.appendChild(nextButton);
      }

      pagination.replaceChildren(paginationFragment);
    }

    pagination.addEventListener("click", (event) => {
      if (!(event.target instanceof Element)) return;

      const button = event.target.closest("button[data-page]");
      if (!button || button.disabled) return;

      const page = Number(button.dataset.page);
      const totalPages = Math.ceil(diaries.length / itemsPerPage);
      if (!Number.isInteger(page) || page < 1 || page > totalPages) return;

      currentPage = page;
      renderPage();
    });

    renderPage();
  } catch (error) {
    console.error("월간 소식지를 불러오지 못했습니다.", error);
    diaryCount.textContent = "불러오지 못했어요";
    pagination.replaceChildren();

    const message = document.createElement("li");
    message.className = "month-diary-archive__message";
    message.textContent =
      "월간 소식지를 불러오지 못했습니다. 잠시 후 다시 시도해 주세요.";
    diaryList.replaceChildren(message);
  }
}

document.addEventListener("DOMContentLoaded", loadMonthDiaryArchive);
