// Shared definitions for the poll pages.
// To change a situation's title or picture, edit it here (images live in /images).
window.POLL = {
  items: [
    { key: "dishes", title: "Washing dishes for a 20-person dinner", short: "Washing dishes", image: "/images/dishes.svg" },
    { key: "shock", title: "Receiving a small electric shock", short: "Electric shock", image: "/images/shock.svg" },
    { key: "paint", title: "Painting an apartment", short: "Painting an apartment", image: "/images/paint.svg" },
  ],
  sides: {
    A: { name: "Side A", blurb: "Name your price", prob: null },
    B: { name: "Side B", blurb: "A 90% chance", prob: 90 },
    C: { name: "Side C", blurb: "A 10% chance", prob: 10 },
  },
  money(v) {
    if (!Number.isFinite(v)) return "–";
    const d = v % 1 ? 2 : 0;
    return "$" + v.toLocaleString(undefined, { minimumFractionDigits: d, maximumFractionDigits: d });
  },
};
