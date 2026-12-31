(() => {
  const name = new URLSearchParams(location.search).get("topic");
  if (!["business","projects","surveys","programs"].includes(name)) return;
  for(const link of document.querySelectorAll('a[href="index.html#examples"]')){
    link.href='index.html?topic='+name+'#examples';
    link.textContent="Back to examples";
  }
  PMLang.refresh();
})();
