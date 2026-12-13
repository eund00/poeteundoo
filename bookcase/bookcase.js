(() => {
  "use strict";

  const supabaseClient = window.supabase.createClient(
    "https://jxyucxgpdlfidzwizski.supabase.co",
    "sb_publishable_hhdmoi0xScMatNS8Nb9ZVA_FG-DQoG-",
  );

  const bookList = document.getElementById("book-list");
  const count = document.getElementById("book-count");
  const categoryFilter = document.getElementById("book-category-filter");
  const detailDialog = document.getElementById("book-detail-dialog");
  const dialogLabel = document.getElementById("book-dialog-label");
  const dialogContent = document.getElementById("book-dialog-content");
  const dialogClose = document.getElementById("book-dialog-close");
  let books = [];

  if (
    !bookList ||
    !count ||
    !categoryFilter ||
    !detailDialog ||
    !dialogLabel ||
    !dialogContent ||
    !dialogClose
  )
    return;

  const categoryLabels = {
    read: "읽은 책",
    reading: "읽는 책",
    "to-read": "읽을 책",
  };
  const seasonOrder = ["봄", "여름", "가을", "겨울"];

  function compareBookPeriod(a, b) {
    const aToRead = a.category === "to-read";
    const bToRead = b.category === "to-read";
    if (aToRead !== bToRead) return aToRead ? -1 : 1;

    const aSeason = seasonOrder.indexOf(a.book_season);
    const bSeason = seasonOrder.indexOf(b.book_season);
    const aHasPeriod = Number.isInteger(a.book_year) && aSeason !== -1;
    const bHasPeriod = Number.isInteger(b.book_year) && bSeason !== -1;

    if (aHasPeriod !== bHasPeriod) return aHasPeriod ? -1 : 1;
    if (!aHasPeriod) return 0;

    return b.book_year - a.book_year || bSeason - aSeason;
  }

  function openBookDetail(label, details) {
    dialogLabel.textContent = label;
    dialogLabel.title = label;
    const detailElements = details.map(({ key, value }) => {
      const item = document.createElement("p");
      item.className = `book-dialog__item book-dialog__item--${key}`;
      item.textContent = value;
      return item;
    });
    dialogContent.replaceChildren(...detailElements);
    dialogContent.hidden = details.length === 0;
    detailDialog.showModal();
  }

  function createBookCard(book) {
    const card = document.createElement("article");
    card.className = "book-card";

    const cover = document.createElement("div");
    cover.className = "book-card__cover";

    const badge = document.createElement("span");
    const category = categoryLabels[book.category] ? book.category : "read";
    badge.className = `book-card__badge book-card__badge--${category}`;
    badge.textContent = categoryLabels[category];
    cover.appendChild(badge);

    if (book.cover) {
      const image = document.createElement("img");
      image.src = book.cover;
      image.alt = `${book.title} 표지`;
      image.loading = "lazy";
      cover.appendChild(image);
    } else {
      const fallback = document.createElement("span");
      fallback.className = "book-card__cover-fallback";
      fallback.textContent = book.title;
      cover.appendChild(fallback);
    }

    const info = document.createElement("div");
    info.className = "book-card__info";

    const title = document.createElement("h2");
    title.textContent = book.title;
    info.appendChild(title);

    if (book.author) {
      const author = document.createElement("p");
      author.className = "book-card__author";
      author.textContent = book.author;
      info.appendChild(author);
    }

    if (
      book.book_year ||
      book.book_season ||
      book.author ||
      book.publisher ||
      book.isbn ||
      book.memo
    ) {
      const detailParts = [];
      if (book.memo) {
        detailParts.push({ key: "memo", value: book.memo });
      }
      if (book.book_year && book.book_season) {
        detailParts.push({
          key: "period",
          value: `${book.book_year}년 ${book.book_season}`,
        });
      }
      if (book.isbn) {
        detailParts.push({
          key: "isbn",
          value: `📚 ISBN ${book.isbn}`,
        });
      }

      card.setAttribute("role", "button");
      card.setAttribute("tabindex", "0");
      card.setAttribute("aria-label", `${book.title} 상세 내용 보기`);

      const openDetails = () => {
        const dialogTitle = [
          book.title,
          book.author ? `· ${book.author}` : "",
          book.publisher ? `(${book.publisher})` : "",
        ]
          .filter(Boolean)
          .join(" ");

        openBookDetail(dialogTitle, detailParts);
      };

      card.addEventListener("click", openDetails);
      card.addEventListener("keydown", (event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          openDetails();
        }
      });
    }

    card.append(cover, info);
    return card;
  }

  function showBooks() {
    const selectedCategory = categoryFilter.value;
    const visibleBooks =
      selectedCategory === "all"
        ? books
        : books.filter((book) => book.category === selectedCategory);

    count.textContent = `${visibleBooks.length}권`;

    if (visibleBooks.length === 0) {
      const empty = document.createElement("div");
      empty.className = "bookcase__empty";

      const message = document.createElement("p");
      message.textContent =
        selectedCategory === "all"
          ? "아직 책이 아직 없네요, 쩝…."
          : `${categoryLabels[selectedCategory]}이 아직 없네요….`;

      const hint = document.createElement("p");
      hint.textContent = "😓";

      empty.append(message, hint);
      bookList.replaceChildren(empty);
      return;
    }

    bookList.replaceChildren(...visibleBooks.map(createBookCard));
  }

  function showLoadError() {
    count.textContent = "";
    const errorMessage = document.createElement("p");
    errorMessage.className = "bookcase__empty";
    errorMessage.setAttribute("role", "alert");
    errorMessage.textContent =
      "책 목록을 불러오지 못했어요. 잠시 후 다시 방문해 주세요.";
    bookList.replaceChildren(errorMessage);
  }

  async function loadBooks() {
    try {
      const { data, error } = await supabaseClient
        .from("bookcase_books")
        .select(
          "title, author, publisher, book_year, book_season, isbn, cover_url, memo, category",
        )
        .eq("is_published", true)
        .order("created_at", { ascending: false });

      if (error) throw error;
      if (!Array.isArray(data)) {
        throw new Error("책 목록 데이터 형식이 올바르지 않습니다.");
      }

      books = data
        .map((book) => ({
          ...book,
          cover: book.cover_url,
        }))
        .sort(compareBookPeriod);
      showBooks();
    } catch (error) {
      console.error("책장 목록을 불러오지 못했습니다.", error);
      showLoadError();
    }
  }

  categoryFilter.addEventListener("change", showBooks);
  dialogClose.addEventListener("click", () => detailDialog.close());
  detailDialog.addEventListener("click", (event) => {
    if (event.target === detailDialog) detailDialog.close();
  });

  showBooks();
  loadBooks();
})();
