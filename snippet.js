// Made by taim (https://taim.lol) - 2026-12-28
// Feel free to use this code, edit, modify, and publish it. Giving credit is optional :)


fetch("/_a/hit?p=" + encodeURIComponent(location.pathname), {
  method: "POST",
  credentials: "omit"
}).catch(() => {});
