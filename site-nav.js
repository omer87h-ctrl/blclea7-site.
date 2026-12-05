"use strict";
document.body.classList.add("js");
const menu = document.querySelector(".menu");
const nav = document.getElementById("navigation");
if (menu && nav) {
  menu.addEventListener("click", () => {
    const open = menu.getAttribute("aria-expanded") !== "true";
    menu.setAttribute("aria-expanded", String(open));
    nav.classList.toggle("open", open);
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && menu.getAttribute("aria-expanded") === "true") {
      menu.click();
      menu.focus();
    }
  });
}
