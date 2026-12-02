(() => {
    'use strict';

    const $ = id => document.getElementById(id);
    const romsContainer = $('romsContainer');
    const romSearch = $('romSearch');
    const deviceFilter = $('deviceFilter');
    const androidVersionFilter = $('androidVersionFilter');
    const noResults = $('noResults');
    const resultCount = $('resultCount');

    const modal = $('romModal');
    const closeBtn = $('closeModal');
    const changelogToggle = $('changelogToggle');
    const changelogContainer = $('changelogContainer');
    const changelogList = $('modalChangelog');
    const changelogLoading = $('changelogLoading');
    const changelogError = $('changelogError');

    let romsData = [];
    let currentRom = null;
    let lastFocus = null;
    let changelogLoaded = false;

    // Only http(s) links are ever put into href/fetch.
    const isHttpUrl = u => /^https?:\/\/\S+$/i.test(u || '');

    // Build nodes with textContent only: ROM data never goes through innerHTML.
    function el(tag, cls, text) {
        const e = document.createElement(tag);
        if (cls) e.className = cls;
        if (text !== undefined) e.textContent = text;
        return e;
    }

    function renderRomCards(list) {
        romsContainer.replaceChildren();
        noResults.classList.toggle('hidden', list.length > 0);
        resultCount.textContent = `${list.length} ROM${list.length === 1 ? '' : 's'}`;

        list.forEach(rom => {
            const card = el('div', 'group cursor-pointer rounded-2xl border border-white/10 bg-slate-900/70 p-6 transition hover:-translate-y-1 hover:border-indigo-400/50 hover:shadow-xl hover:shadow-indigo-950/40');
            card.tabIndex = 0;
            card.setAttribute('role', 'button');
            card.setAttribute('aria-label', `View details for ${rom.name}`);

            const chips = el('div', 'mb-5 flex flex-wrap gap-2');
            [rom.device, rom.androidVersion].forEach(t =>
                chips.append(el('span', 'rounded-md bg-white/5 px-2.5 py-1 text-xs text-slate-300 ring-1 ring-white/10', t)));

            card.append(
                el('h3', 'mb-2 text-xl font-semibold text-white', rom.name),
                el('p', 'mb-4 text-slate-300', rom.desc),
                chips,
                el('span', 'font-semibold text-indigo-300 group-hover:text-indigo-200', 'View details →')
            );
            card.addEventListener('click', () => openRomModal(rom));
            card.addEventListener('keydown', e => {
                if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openRomModal(rom); }
            });
            romsContainer.append(card);
        });
    }

    function fillSelect(select, values, allLabel) {
        select.replaceChildren(new Option(allLabel, ''));
        [...new Set(values)]
            .sort((a, b) => b.localeCompare(a, undefined, { numeric: true })) // newest Android first
            .forEach(v => select.append(new Option(v, v)));
    }

    function populateFilters() {
        fillSelect(deviceFilter, romsData.map(r => r.device), 'All Devices');
        fillSelect(androidVersionFilter, romsData.map(r => r.androidVersion), 'All Android Versions');
    }

    function filterRoms() {
        const q = romSearch.value.toLowerCase();
        renderRomCards(romsData.filter(rom =>
            (!deviceFilter.value || rom.device === deviceFilter.value) &&
            (!androidVersionFilter.value || rom.androidVersion === androidVersionFilter.value) &&
            [rom.name, rom.desc, rom.device, rom.androidVersion].some(f => f.toLowerCase().includes(q))
        ));
    }

    // --- Details modal ---

    function openRomModal(rom) {
        currentRom = rom;
        lastFocus = document.activeElement;

        $('modalRomName').textContent = rom.name;
        $('modalRomDesc').textContent = rom.desc;
        $('modalDevice').textContent = rom.device;
        $('modalAndroidVersion').textContent = rom.androidVersion;

        [['modalDownload', rom.downloadUrl], ['modalSource', rom.sourceUrl], ['modalDeviceTree', rom.deviceTreeUrl]].forEach(([id, url]) => {
            const a = $(id);
            const ok = isHttpUrl(url);
            a.href = ok ? url : '#';
            a.classList.toggle('hidden', !ok);
        });

        changelogContainer.classList.add('hidden');
        changelogToggle.setAttribute('aria-expanded', 'false');
        changelogList.replaceChildren();
        changelogError.classList.add('hidden');
        changelogLoading.classList.add('hidden');
        changelogLoaded = false;

        modal.classList.remove('hidden');
        modal.classList.add('flex');
        document.body.classList.add('overflow-hidden');
        closeBtn.focus();
    }

    function closeModal() {
        modal.classList.add('hidden');
        modal.classList.remove('flex');
        document.body.classList.remove('overflow-hidden');
        currentRom = null;
        if (lastFocus) lastFocus.focus();
    }

    changelogToggle.addEventListener('click', async () => {
        const open = !changelogContainer.classList.toggle('hidden');
        changelogToggle.setAttribute('aria-expanded', String(open));
        if (!open || changelogLoaded) return;

        const rom = currentRom;
        const fail = msg => { changelogError.textContent = msg; changelogError.classList.remove('hidden'); };
        changelogError.classList.add('hidden');

        if (!isHttpUrl(rom.changelogUrl)) return fail('No changelog available for this ROM.');

        changelogLoading.classList.remove('hidden');
        const ctl = new AbortController();
        const timer = setTimeout(() => ctl.abort(), 8000);
        try {
            const res = await fetch(rom.changelogUrl, { signal: ctl.signal });
            if (!res.ok) throw new Error(res.statusText || res.status);
            const lines = (await res.text()).split('\n').map(s => s.trim()).filter(Boolean).slice(0, 200);
            if (rom !== currentRom) return; // modal was closed or switched meanwhile
            if (!lines.length) throw new Error('empty');
            lines.forEach(t => changelogList.append(el('li', '', t)));
            changelogLoaded = true;
        } catch (err) {
            if (rom === currentRom) fail('Failed to load changelog. Check the link or try again later.');
        } finally {
            clearTimeout(timer);
            changelogLoading.classList.add('hidden');
        }
    });

    closeBtn.addEventListener('click', closeModal);
    modal.addEventListener('click', e => { if (e.target === modal) closeModal(); });

    document.addEventListener('keydown', e => {
        if (modal.classList.contains('hidden')) return;
        if (e.key === 'Escape') return closeModal();
        if (e.key !== 'Tab') return;
        // Keep Tab inside the dialog.
        const items = [...modal.querySelectorAll('a[href], button')].filter(n => n.offsetParent !== null);
        const first = items[0], last = items[items.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    });

    // --- Mobile menu ---

    const menu = $('menu');
    const menuBtn = $('menuBtn');
    const setMenu = open => { menu.classList.toggle('hidden', !open); menuBtn.setAttribute('aria-expanded', String(open)); };
    menuBtn.addEventListener('click', () => setMenu(menu.classList.contains('hidden')));
    menu.addEventListener('click', e => { if (e.target.closest('a')) setMenu(false); });

    // --- Start ---

    $('year').textContent = new Date().getFullYear();
    romSearch.addEventListener('input', filterRoms);
    deviceFilter.addEventListener('change', filterRoms);
    androidVersionFilter.addEventListener('change', filterRoms);

    // roms.json is the only place ROMs are edited (see GUIDE.md).
    fetch('roms.json', { cache: 'no-cache' })
        .then(res => { if (!res.ok) throw new Error(res.statusText || res.status); return res.json(); })
        .then(data => {
            if (!Array.isArray(data)) throw new Error('roms.json must be a list');
            // Skip malformed entries so one typo can't break the whole page.
            romsData = data.filter(r => r && ['id', 'name', 'device', 'androidVersion', 'desc'].every(k => typeof r[k] === 'string' && r[k]));
            $('stats').textContent = `${romsData.length} ROMs · ${new Set(romsData.map(r => r.device)).size} devices`;
            populateFilters();
            filterRoms();
        })
        .catch(err => {
            console.error('Could not load roms.json:', err);
            noResults.textContent = 'Could not load the ROM list. Please try again later.';
            noResults.classList.remove('hidden');
        });
})();
