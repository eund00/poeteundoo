(() => {
  "use strict";

  const supabaseClient = window.supabase.createClient(
    "https://jxyucxgpdlfidzwizski.supabase.co",
    "sb_publishable_hhdmoi0xScMatNS8Nb9ZVA_FG-DQoG-",
  );

  const videoList = document.getElementById("video-list");
  const count = document.getElementById("video-count");
  const categoryFilter = document.getElementById("video-category-filter");
  let videos = [];

  if (!videoList || !count || !categoryFilter) return;

  const categoryLabels = {
    drama: "드라마",
    movie: "영화",
    cartoon: "만화",
    variety: "예능",
  };

  function formatVideoDate(value) {
    const [year, month, day] = value.slice(0, 10).split("-");
    return year && month && day ? `${year}年${month}月${day}日` : "";
  }

  function createVideoCard(video) {
    const card = document.createElement("article");
    card.className = "video-card";

    const thumbnail = document.createElement("div");
    thumbnail.className = "video-card__thumbnail";

    const badge = document.createElement("span");
    const category = categoryLabels[video.category]
      ? video.category
      : "drama";
    badge.className = `video-card__badge video-card__badge--${category}`;
    badge.textContent = categoryLabels[category];
    thumbnail.appendChild(badge);

    if (video.thumbnail_url) {
      const image = document.createElement("img");
      image.src = video.thumbnail_url;
      image.alt = `${video.title} 썸네일`;
      image.loading = "lazy";
      thumbnail.appendChild(image);
    } else {
      const fallback = document.createElement("span");
      fallback.className = "video-card__thumbnail-fallback";
      fallback.textContent = video.title;
      thumbnail.appendChild(fallback);
    }

    const info = document.createElement("div");
    info.className = "video-card__info";

    const title = document.createElement("h2");
    title.textContent = video.title;
    info.appendChild(title);

    if (video.created_at) {
      const date = document.createElement("p");
      date.className = "video-card__date";
      date.textContent = formatVideoDate(video.created_at);
      info.appendChild(date);
    }

    if (video.description) {
      const description = document.createElement("p");
      description.className = "video-card__note";
      description.textContent = video.description;
      info.appendChild(description);
    }

    card.append(thumbnail, info);
    return card;
  }

  function showVideos() {
    const selectedCategory = categoryFilter.value;
    const visibleVideos =
      selectedCategory === "all"
        ? videos
        : videos.filter((video) => video.category === selectedCategory);

    count.textContent = `${visibleVideos.length}개`;

    if (visibleVideos.length === 0) {
      const empty = document.createElement("div");
      empty.className = "videocase__empty";

      const message = document.createElement("p");
      message.textContent =
        selectedCategory === "all"
          ? "아직 영상이 없네요, 쩝…."
          : `${categoryLabels[selectedCategory]}이 아직 없네요….`;

      const hint = document.createElement("p");
      hint.textContent = "😓";

      empty.append(message, hint);
      videoList.replaceChildren(empty);
      return;
    }

    videoList.replaceChildren(...visibleVideos.map(createVideoCard));
  }

  function showLoadError() {
    count.textContent = "";
    const errorMessage = document.createElement("p");
    errorMessage.className = "videocase__empty";
    errorMessage.setAttribute("role", "alert");
    errorMessage.textContent =
      "영상 목록을 불러오지 못했어요. 잠시 후 다시 방문해 주세요.";
    videoList.replaceChildren(errorMessage);
  }

  async function loadVideos() {
    try {
      const { data, error } = await supabaseClient
        .from("videocase_videos")
        .select(
          "title, description, thumbnail_url, category, created_at",
        )
        .eq("is_published", true)
        .order("created_at", { ascending: false });

      if (error) throw error;
      if (!Array.isArray(data)) {
        throw new Error("영상 목록 데이터 형식이 올바르지 않습니다.");
      }

      videos = data;
      showVideos();
    } catch (error) {
      console.error("비디오장 목록을 불러오지 못했습니다.", error);
      showLoadError();
    }
  }

  categoryFilter.addEventListener("change", showVideos);

  showVideos();
  loadVideos();
})();
