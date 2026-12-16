// Saved cars: the list kept on this device, sent to the shop in one WhatsApp message.
(function () {
  const L = AM.lot, S = AM.data().settings;
  const $ = id => document.getElementById(id);

  function draw() {
    const list = L.saved();
    const shown = [...$('savedGrid').children].map(t => t.dataset.slug);
    // leave the cards alone if only their buttons changed
    if (shown.join() !== list.join()) {
      $('savedGrid').innerHTML = list.map(s => L.cardHTML(L.bySlug[s])).join('');
      L.wire($('savedGrid'));
    }
    $('savedEmpty').hidden = list.length > 0;
    $('savedActs').hidden = !list.length;
    $('savedLead').textContent = list.length
      ? `${list.length === 1 ? '1 car' : list.length + ' cars'} saved on this device. Send the list to us and we'll tell you which are still here.`
      : 'Cars you tap ♡ on stay here on this phone or computer.';
    const lines = list.map((s, k) => {
      const c = L.bySlug[s];
      return `${k + 1}. ${AM.name(c)} (${c.cond.toLowerCase()}, ${AM.naira(c.price)}) ${location.origin}/cars/${s}/`;
    });
    const text = `Hi, I'm interested in these cars:\n${lines.join('\n')}\nWhich of them are still available?`;
    $('savedWa').href = `https://wa.me/${S.phone_wa}?text=${encodeURIComponent(text)}`;
    $('savedCmp').disabled = list.length < 2;
    $('savedCmp').lastChild.textContent = list.length > 3 ? 'Compare the first three' : 'Compare these';
  }

  $('savedCmp').addEventListener('click', () => {
    const list = L.saved().slice(0, 3);
    L.setCompare(list);
    location.href = `/compare/?cars=${list.join(',')}`;
  });

  // redraw whenever the saved list changes, here or in another tab
  document.addEventListener('am-change', draw);
  addEventListener('storage', draw);
  draw();
})();
