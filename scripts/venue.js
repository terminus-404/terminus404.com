const $ = (s) => document.querySelector(s),
  dialog = $("dialog");
if (dialog) {
  const photos = [...document.querySelectorAll(".photo")];
  let active = 0;

  function openPhoto(i) {
    active = (i + photos.length) % photos.length;
    const button = photos[active],
      thumbnail = button.querySelector("img"),
      large = dialog.querySelector("img");
    large.sizes = "96vw";
    large.srcset = thumbnail.srcset;
    large.src = thumbnail.src;
    large.alt = thumbnail.alt;
    $("#full").href =
      "images/gallery/" + button.dataset.photo + "-7680.webp" + new URL(thumbnail.src).search;
    if (!dialog.open) dialog.showModal();
  }

  photos.forEach((p, i) => (p.onclick = () => openPhoto(i)));
  $("#prev").onclick = () => openPhoto(active - 1);
  $("#next").onclick = () => openPhoto(active + 1);
  dialog.onkeydown = (e) => {
    if (e.key === "ArrowLeft") openPhoto(active - 1);
    if (e.key === "ArrowRight") openPhoto(active + 1);
  };
  dialog.onclick = (e) => {
    if (e.target === dialog) dialog.close();
  };
} else {
  const target = $("#feed"),
    key = $(".news").dataset.feed,
    isUpcoming = key === "upcoming";
  function add(parent, type, value, color) {
    const el = document.createElement(type);
    el.textContent = value;
    if (color) el.style.color = color;
    parent.append(el);
    return el;
  }

  const date = new Intl.DateTimeFormat("en-US", {
    timeZone: "America/New_York",
    dateStyle: "medium",
  });

  fetch("/updates.json", { cache: "no-cache" })
    .then((r) => {
      if (!r.ok) throw Error();
      return r.json();
    })
    .then((data) => {
      const colors = {
        "New Feature": "#64ebfa",
        "Bug Fix": "#ff85b7",
        Accessibility: "#8ae5df",
        Performance: "#66d5ff",
        Rework: "#c69aff",
        Improvement: "#88abff",
        Visuals: "#f993ff",
        Audio: "#aeafff",
        ...data.custom,
        Other: "#bcbdd6",
      };

      const prefix = "/changelog/";
      const selected = !isUpcoming && location.pathname.startsWith(prefix)
        ? location.pathname.slice(prefix.length)
        : "";
      const versionPattern = /^v\d+\.\d+\.\d+$/;
      const past = data.archive || {};
      const versions = Object.keys(past)
        .filter((v) => versionPattern.test(v))
        .sort((a, b) => b.localeCompare(a, "en", { numeric: true }));
      const releaseRows = (version) => {
        if (version === data.version)
          return data.releases.filter((ticket) => ticket.introducedIn === version);
        return versions.includes(version) ? past[version] : [];
      };
      const rows = selected ? releaseRows(selected) : data[key],
        primary = (ticket) => ticket.tags?.find((tag) => Object.hasOwn(colors, tag)) || "Other";
      $("#count").textContent = isUpcoming && !rows.length ? "" : "(" + rows.length + ")";
      if (isUpcoming && !rows.length) $(".kicker").remove();
      if (!isUpcoming && data.version) $(".kicker").textContent = "Latest build " + data.version;
      if (selected) {
        const label = rows.length ? "Release " + selected : "Release unavailable";
        $(".kicker").textContent = label;
        document.title = "TERMINUS 404 | CHANGELOG" + (rows.length ? " " + selected : "");
        if (rows.length) $('link[rel="canonical"]').href = location.origin + location.pathname;
      }
      target.replaceChildren();
      if (!rows.length)
        add(
          target,
          "p",
          isUpcoming ? "404 TASKS NOT FOUND." : selected ? "This release is unavailable." : "No changes have been released yet.",
        );
      // The tracker ranks each feed once for the site and the VRChat poster.
      let previousType;
      for (const ticket of rows) {
        const type = primary(ticket);
        if (!isUpcoming && type !== previousType) add(target, "h2", type, colors[type]);
        previousType = type;
        const entry = add(target, "article", ""),
          head = add(entry, "div", "");
        if (isUpcoming) {
          const status = ticket.status || "In Progress";
          const badge = add(head, "strong", status);
          badge.className = "status";
          badge.dataset.status = status;
        }
        add(head, "h3", ticket.title);
        if (!isUpcoming && !selected && versionPattern.test(ticket.introducedIn)) {
          const note = add(head, "small", "Introduced in ");
          const link = add(note, "a", ticket.introducedIn, colors["New Feature"]);
          link.href = prefix + ticket.introducedIn;
          link.style.textDecoration = "underline";
          link.style.textUnderlineOffset = "3px";
        }
        if (isUpcoming && ticket.lastWorkedAt)
          add(head, "small", "Last worked on " + date.format(new Date(ticket.lastWorkedAt)));
        const tags = add(head, "div", "");
        tags.className = "tags";
        for (const t of ticket.tags || [])
          if (isUpcoming || t !== type) add(tags, "span", t, colors[t]);
        if (ticket.summary !== ticket.title) add(entry, "p", ticket.summary);
      }

      if (!isUpcoming && (selected || versions.length)) {
        add(target, "h2", selected ? "Changelog" : "Past releases", colors["New Feature"]);
        const links = add(target, "div", "");
        links.setAttribute("role", "navigation");
        links.setAttribute("aria-label", "Release navigation");
        for (const version of selected ? ["Latest changelog"] : versions.slice(0, 5)) {
          const link = add(links, "a", version, colors["New Feature"]);
          link.href = selected ? "/changelog" : prefix + version;
          link.style.cssText = "display:inline-block;padding:12px 24px 12px 0;color:#64ebfa;text-decoration:underline;text-underline-offset:4px";
        }
      }
    })
    .catch(() => (target.textContent = "Updates are unavailable. Please try again later."));
}
