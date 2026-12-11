(() => {
  "use strict";

  const supabaseClient = window.supabase.createClient(
    "https://jxyucxgpdlfidzwizski.supabase.co",
    "sb_publishable_hhdmoi0xScMatNS8Nb9ZVA_FG-DQoG-",
  );

  const tabs = Array.from(document.querySelectorAll("[data-book-category]"));
  const bookList = document.getElementById("book-list");
  const count = document.getElementById("book-count");
  let books = [];

  if (!bookList || !count || tabs.length === 0) return;

  function createBookCard(book) {
    const card = document.createElement("article");
    card.className = "book-card";

    const cover = document.createElement("div");
    cover.className = "book-card__cover";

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

    const details = book.isbn ? [`ISBN ${book.isbn}`] : [];

    if (details.length > 0) {
      const metadata = document.createElement("p");
      metadata.className = "book-card__note";
      metadata.textContent = details.join("\n");
      info.appendChild(metadata);
    }

    card.append(cover, info);
    return card;
  }

  function showCategory(category) {
    const categoryBooks = books.filter((book) => book.category === category);
    const isRead = category === "read";

    tabs.forEach((tab) => {
      const isSelected = tab.dataset.bookCategory === category;
      tab.classList.toggle("is-active", isSelected);
      tab.setAttribute("aria-selected", String(isSelected));
      tab.tabIndex = isSelected ? 0 : -1;
    });

    bookList.setAttribute(
      "aria-labelledby",
      isRead ? "read-tab" : "to-read-tab",
    );
    count.textContent = `${categoryBooks.length}권`;

    if (categoryBooks.length === 0) {
      const empty = document.createElement("div");
      empty.className = "bookcase__empty";

      const message = document.createElement("p");
      message.textContent = isRead
        ? "아직 읽은 책을 기록하지 않았어요."
        : "읽고 싶은 책을 천천히 담아 둘게요.";

      const hint = document.createElement("p");
      hint.textContent = "책 목록을 추가하면 이곳에 표시됩니다.";

      empty.append(message, hint);
      bookList.replaceChildren(empty);
      return;
    }

    bookList.replaceChildren(...categoryBooks.map(createBookCard));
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
        .select("title, author, isbn, cover_url, category")
        .eq("is_published", true)
        .order("created_at", { ascending: false });

      if (error) throw error;
      if (!Array.isArray(data)) {
        throw new Error("책 목록 데이터 형식이 올바르지 않습니다.");
      }

      books = data.map((book) => ({
        ...book,
        cover: book.cover_url,
      }));
      showCategory(
        tabs.find((tab) => tab.getAttribute("aria-selected") === "true")
          ?.dataset.bookCategory || "read",
      );
    } catch (error) {
      console.error("책장 목록을 불러오지 못했습니다.", error);
      showLoadError();
    }
  }

  tabs.forEach((tab, index) => {
    tab.addEventListener("click", () => {
      showCategory(tab.dataset.bookCategory);
    });

    tab.addEventListener("keydown", (event) => {
      let nextIndex = index;

      if (event.key === "ArrowRight") {
        nextIndex = (index + 1) % tabs.length;
      } else if (event.key === "ArrowLeft") {
        nextIndex = (index - 1 + tabs.length) % tabs.length;
      } else if (event.key === "Home") {
        nextIndex = 0;
      } else if (event.key === "End") {
        nextIndex = tabs.length - 1;
      } else {
        return;
      }

      event.preventDefault();
      tabs[nextIndex].focus();
      showCategory(tabs[nextIndex].dataset.bookCategory);
    });
  });

  showCategory("read");
  loadBooks();
})();
