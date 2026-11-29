"use strict";

const SUPABASE_URL = "https://jxyucxgpdlfidzwizski.supabase.co";
const SUPABASE_KEY = "sb_publishable_hhdmoi0xScMatNS8Nb9ZVA_FG-DQoG-";

function getInterviewTimestamp(value) {
  const match = /^(\d{4})\.(\d{1,2})\.(\d{1,2})$/.exec(value);
  if (!match) return Number.NaN;

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const timestamp = Date.UTC(year, month - 1, day);
  const parsed = new Date(timestamp);

  if (
    parsed.getUTCFullYear() !== year ||
    parsed.getUTCMonth() !== month - 1 ||
    parsed.getUTCDate() !== day
  ) {
    return Number.NaN;
  }

  return timestamp;
}

function getSafeInterviewURL(value) {
  if (!value) return null;

  try {
    const url = new URL(value, window.location.href);
    return ["http:", "https:"].includes(url.protocol) ? url.href : null;
  } catch {
    return null;
  }
}

function createInterviewItem(interview) {
  const item = document.createElement("li");
  item.className = "interview-archive__item";

  const url = getSafeInterviewURL(interview.url);
  const content = document.createElement(url ? "a" : "div");
  content.className = "interview-archive__link";

  if (url) {
    content.href = url;
    content.target = "_blank";
    content.rel = "noopener noreferrer";
  }

  const date = document.createElement("span");
  date.className = "interview-archive__date";
  date.textContent = interview.date || "";

  const category = document.createElement("span");
  category.className = "interview-archive__category";
  category.textContent = interview.category || "";

  const title = document.createElement("strong");
  title.className = "interview-archive__item-title";
  title.textContent = interview.title || "";

  content.append(date, category, title);
  item.appendChild(content);
  return item;
}

async function loadInterviewArchive() {
  const interviewList = document.getElementById("interview-archive-list");
  const interviewCount = document.getElementById("interview-count");
  const interviewPagination = document.getElementById(
    "interview-archive-pagination",
  );
  if (!interviewList || !interviewCount || !interviewPagination) return;

  try {
    const db = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);
    const { data: interviews, error } = await db
      .from("notices")
      .select("date, category, title, url");

    if (error) throw error;
    if (!Array.isArray(interviews)) {
      throw new Error("인터뷰 데이터 형식이 올바르지 않습니다.");
    }

    interviews.sort((a, b) => {
      return getInterviewTimestamp(b.date) - getInterviewTimestamp(a.date);
    });

    const itemsPerPage = 5;
    let currentPage = 1;
    let firstPageHeight = null;

    interviewCount.textContent = `${interviews.length}개의 이야기`;

    if (interviews.length === 0) {
      const message = document.createElement("li");
      message.className = "interview-archive__message";
      message.textContent = "아직 등록된 이야기가 없습니다.";
      interviewList.replaceChildren(message);
      interviewPagination.replaceChildren();
      return;
    }

    function renderInterviewPage() {
      const totalPages = Math.ceil(interviews.length / itemsPerPage);
      const startIndex = (currentPage - 1) * itemsPerPage;
      const listFragment = document.createDocumentFragment();

      interviews
        .slice(startIndex, startIndex + itemsPerPage)
        .forEach((interview) => {
          listFragment.appendChild(createInterviewItem(interview));
        });
      interviewList.replaceChildren(listFragment);

      if (currentPage === 1 && totalPages > 1 && firstPageHeight === null) {
        firstPageHeight = interviewList.getBoundingClientRect().height;
        interviewList.style.minHeight = `${firstPageHeight}px`;
      }

      const paginationFragment = document.createDocumentFragment();
      if (totalPages > 1) {
        const previousButton = document.createElement("button");
        previousButton.type = "button";
        previousButton.className = "interview-archive__page-button";
        previousButton.dataset.page = String(currentPage - 1);
        previousButton.setAttribute("aria-label", "이전 페이지");
        previousButton.textContent = "‹";
        previousButton.disabled = currentPage === 1;
        paginationFragment.appendChild(previousButton);

        for (let page = 1; page <= totalPages; page += 1) {
          const pageButton = document.createElement("button");
          pageButton.type = "button";
          pageButton.className = "interview-archive__page-button";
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
        nextButton.className = "interview-archive__page-button";
        nextButton.dataset.page = String(currentPage + 1);
        nextButton.setAttribute("aria-label", "다음 페이지");
        nextButton.textContent = "›";
        nextButton.disabled = currentPage === totalPages;
        paginationFragment.appendChild(nextButton);
      }

      interviewPagination.replaceChildren(paginationFragment);
    }

    interviewPagination.addEventListener("click", (event) => {
      if (!(event.target instanceof Element)) return;

      const button = event.target.closest("button[data-page]");
      if (!button || button.disabled) return;

      const page = Number(button.dataset.page);
      const totalPages = Math.ceil(interviews.length / itemsPerPage);
      if (!Number.isInteger(page) || page < 1 || page > totalPages) return;

      currentPage = page;
      renderInterviewPage();
    });

    renderInterviewPage();
  } catch (error) {
    console.error("인터뷰 목록을 불러오지 못했습니다.", error);
    interviewCount.textContent = "불러오지 못했어요";
    interviewPagination.replaceChildren();

    const message = document.createElement("li");
    message.className = "interview-archive__message";
    message.textContent = "인터뷰 목록을 불러오지 못했습니다. 잠시 후 다시 시도해 주세요.";
    interviewList.replaceChildren(message);
  }
}

document.addEventListener("DOMContentLoaded", loadInterviewArchive);
