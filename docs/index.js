    // ---------- Shared Helpers ----------
    function escapeHtml(s) {
      return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    }

    function showToast(msg) {
      const toast = document.getElementById('toast');
      toast.textContent = msg;
      toast.classList.remove('opacity-0', 'pointer-events-none', 'translate-y-2');
      toast.classList.add('opacity-100', 'translate-y-0');
      clearTimeout(window.__toastTimer);
      window.__toastTimer = setTimeout(() => {
        toast.classList.add('opacity-0', 'pointer-events-none', 'translate-y-2');
        toast.classList.remove('opacity-100', 'translate-y-0');
      }, 2000);
    }

    function copyToClipboard(text, message = 'Copied!') {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'absolute';
      ta.style.left = '-9999px';
      document.body.appendChild(ta);
      ta.select();
      try {
        document.execCommand('copy');
        showToast(message);
      } catch {
        showToast('Press Ctrl+C to copy');
      }
      document.body.removeChild(ta);
    }

    document.querySelectorAll('.copy-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        copyToClipboard(btn.dataset.copy, btn.dataset.copyMsg || 'Copied!');
        const lbl = btn.querySelector('.copy-label');
        if (lbl) {
          const prev = lbl.textContent;
          lbl.textContent = 'Copied!';
          setTimeout(() => { lbl.textContent = prev; }, 1600);
        }
      });
    });

    // Scroll reveal
    const observer = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('visible');
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.1 });
    document.querySelectorAll('.reveal').forEach(el => observer.observe(el));

    // ---------- 1. Hero Looping Before -> Pipeline -> After Animation ----------
    const HERO_STAGES = [
      {
        badge: 'Before · Raw unordered CSV',
        status: 'Garbage 3rd column + unsorted',
        cls: 'is-dirty',
        lines: [
          '42,  Alice , TEMP_JUNK_99',
          ' 7, Bob   ,OLD_IMPORT_X',
          '19,   Cara,  DEBUG_ROW_4',
          ' 3,Dan    ,STALE_FLAG_01'
        ]
      },
      {
        badge: 'Step 1 · Truncate last column & trim',
        status: 'Dropped 3rd col + extra spaces',
        cls: 'is-mid',
        lines: [
          '42, Alice',
          '7, Bob',
          '19, Cara',
          '3, Dan'
        ]
      },
      {
        badge: 'Step 2 · Sort ascending by numeric ID',
        status: 'Ordered 3 → 7 → 19 → 42',
        cls: 'is-mid',
        lines: [
          '3, Dan',
          '7, Bob',
          '19, Cara',
          '42, Alice'
        ]
      },
      {
        badge: 'After · Wrap into SQL INSERT script',
        status: '✓ Ready to execute',
        cls: 'is-clean',
        lines: [
          "INSERT INTO users (id, name) VALUES (3, 'Dan');",
          "INSERT INTO users (id, name) VALUES (7, 'Bob');",
          "INSERT INTO users (id, name) VALUES (19, 'Cara');",
          "INSERT INTO users (id, name) VALUES (42, 'Alice');"
        ]
      }
    ];

    let heroStage = 0;
    const heroDots = Array.from(document.querySelectorAll('.hero-dot'));
    function renderHeroStage() {
      const stage = HERO_STAGES[heroStage];
      document.getElementById('hero-step-badge').textContent = stage.badge;
      document.getElementById('hero-status').textContent = stage.status;
      document.getElementById('hero-pipeline-lines').innerHTML = stage.lines
        .map(l => `<div class="pipe-line ${stage.cls} px-3.5 py-1 rounded">${escapeHtml(l)}</div>`)
        .join('');
      heroDots.forEach((d, idx) => {
        d.className = idx === heroStage
          ? 'hero-dot w-2 h-2 rounded-full bg-saddle-400 scale-125 transition-all'
          : idx < heroStage
            ? 'hero-dot w-2 h-2 rounded-full bg-sage-400 transition-all'
            : 'hero-dot w-2 h-2 rounded-full bg-white/20 transition-all';
      });
      heroStage = (heroStage + 1) % HERO_STAGES.length;
    }
    renderHeroStage();
    setInterval(renderHeroStage, 2300);

    // ---------- 2. Interactive Multi-Step Pipeline Playground ----------
    const WORKFLOWS = {
      'csv-sql': {
        subtitle: 'Unordered CSV with garbage 3rd column → clean SQL INSERT statements',
        input: [
          '42,  Alice ,TEMP_JUNK_99',
          ' 7, Bob   , OLD_IMPORT_X',
          '19,   Cara,DEBUG_ROW_4',
          ' 3,Dan    , STALE_FLAG_01',
          '28,  Evan ,TEMP_JUNK_12',
          '11, Faye  ,ARCHIVE_ME_0'
        ].join('\n'),
        steps: [
          {
            id: 'drop-col',
            label: '1. Truncate Last Column',
            desc: 'Drop garbage 3rd CSV col',
            fn: lines => lines.map(l => {
              const parts = l.split(',');
              return parts.length >= 2 ? parts.slice(0, 2).join(',') : l;
            })
          },
          {
            id: 'trim',
            label: '2. Trim Start/End & Spaces',
            desc: 'Clean padding around commas',
            fn: lines => lines.map(l => l.trim().replace(/\s*,\s*/g, ', ').replace(/\s{2,}/g, ' '))
          },
          {
            id: 'sort-id',
            label: '3. Sort Ascending by ID',
            desc: 'Numeric sort on first column',
            fn: lines => [...lines].sort((a, b) => (parseInt(a, 10) || 0) - (parseInt(b, 10) || 0))
          },
          {
            id: 'wrap-sql',
            label: '4. Wrap Prefix / Suffix',
            desc: 'Generate SQL INSERT INTO users',
            fn: lines => lines.map(l => {
              const [id, name] = l.split(',').map(s => (s || '').trim());
              return name ? `INSERT INTO users (id, name) VALUES (${id}, '${name}');` : l;
            })
          }
        ]
      },
      'debug-log': {
        subtitle: 'Noisy out-of-order debug log → clean chronological entries',
        input: [
          '# === DUMP START (ignore header) ===',
          'NOISE|worker=04| 2026-12-28 08:14:09  WARN   Retry #2 timeout',
          '  *** heartbeat ok (ignore) ***',
          'NOISE|worker=02| 2026-12-28 08:14:02   INFO  Connected to DB',
          'NOISE|worker=04| 2026-12-28 08:14:09  WARN   Retry #2 timeout',
          'NOISE|worker=01| 2026-12-28 08:14:05  ERROR  Null token on /auth',
          '# === END OF CHUNK ===',
          'NOISE|worker=03| 2026-12-28 08:14:12   INFO  Token refreshed'
        ].join('\n'),
        steps: [
          {
            id: 'filter-noise',
            label: '1. Drop Noise Lines',
            desc: 'Remove headers & heartbeats',
            fn: lines => lines.filter(l => /\d{4}-\d{2}-\d{2}\s+\d{2}:\d{2}:\d{2}/.test(l))
          },
          {
            id: 'trunc-lead',
            label: '2. Truncate Leading Prefix',
            desc: 'Strip NOISE|worker=XX| junk',
            fn: lines => lines.map(l => l.replace(/^.*?\|.*?\|\s*/, ''))
          },
          {
            id: 'sort-ts',
            label: '3. Sort by Timestamp',
            desc: 'Chronological ascending order',
            fn: lines => [...lines].sort((a, b) => a.localeCompare(b))
          },
          {
            id: 'trim-dedupe',
            label: '4. Trim & Deduplicate',
            desc: 'Collapse spaces, drop dupes',
            fn: lines => Array.from(new Set(lines.map(l => l.trim().replace(/\s{2,}/g, ' '))))
          }
        ]
      },
      'whitespace': {
        subtitle: 'Copy-pasted config list → trimmed, deduplicated, sorted A–Z',
        input: [
          '   MAX_RETRIES   =   3   ',
          '',
          '\tAPI_TIMEOUT   =  30   ',
          '   CACHE_TTL=300',
          '   MAX_RETRIES   =   3   ',
          '      ',
          '  LOG_LEVEL  =   info   ',
          '\tCACHE_TTL=300  ',
          '  FEATURE_DARK_MODE  =  true'
        ].join('\n'),
        steps: [
          {
            id: 'trim-edges',
            label: '1. Trim Start & Trim End',
            desc: 'Strip leading/trailing tabs',
            fn: lines => lines.map(l => l.trim())
          },
          {
            id: 'collapse',
            label: '2. Collapse Extra Spaces',
            desc: 'Normalize spacing around =',
            fn: lines => lines.map(l => l.replace(/\s+/g, ' ').replace(/\s*=\s*/g, '='))
          },
          {
            id: 'dedupe',
            label: '3. Drop Blanks & Dupes',
            desc: 'Remove empty & duplicate rows',
            fn: lines => Array.from(new Set(lines.filter(l => l.trim().length > 0)))
          },
          {
            id: 'sort-az',
            label: '4. Sort A–Z',
            desc: 'Alphabetical order',
            fn: lines => [...lines].sort((a, b) => a.localeCompare(b))
          }
        ]
      },
      'url-batch': {
        subtitle: 'Raw URLs with query junk & comments → clean JSON array',
        input: [
          '# Staging endpoints exported from Postman',
          'https://api.example.com/v1/users?debug=1&token=abc',
          '  https://api.example.com/v1/orders?page=2  ',
          '// old comment line',
          'https://api.example.com/v1/users?debug=0&ref=xyz',
          'https://api.example.com/v1/health?nocache=true',
          'https://api.example.com/v1/orders?sort=desc'
        ].join('\n'),
        steps: [
          {
            id: 'strip-comments',
            label: '1. Strip Comments / Noise',
            desc: 'Drop # and // comment lines',
            fn: lines => lines.filter(l => !/^\s*(#|\/\/)/.test(l) && l.trim().length > 0)
          },
          {
            id: 'trunc-query',
            label: '2. Truncate After "?"',
            desc: 'Drop trailing query string junk',
            fn: lines => lines.map(l => l.split('?')[0])
          },
          {
            id: 'trim-dedupe',
            label: '3. Trim & Deduplicate',
            desc: 'Unique clean endpoint URLs',
            fn: lines => Array.from(new Set(lines.map(l => l.trim())))
          },
          {
            id: 'wrap-json',
            label: '4. Wrap into JSON Array',
            desc: 'Prefix/suffix quote formatting',
            fn: lines => {
              if (!lines.length) return [];
              const body = lines.map((u, idx) => `  "${u}"${idx < lines.length - 1 ? ',' : ''}`);
              return ['[', ...body, ']'];
            }
          }
        ]
      }
    };

    let currentWfKey = 'csv-sql';
    let enabledSteps = new Set(); // start with all active so user immediately sees the magic!

    function selectWorkflow(key) {
      currentWfKey = key;
      const wf = WORKFLOWS[key];
      enabledSteps = new Set(wf.steps.map(s => s.id));

      document.querySelectorAll('.wf-tab').forEach(b => {
        const active = b.dataset.wf === key;
        b.className = active
          ? 'wf-tab px-4 py-2.5 rounded-full text-sm font-medium transition-all bg-espresso-900 text-parchment-50 shadow-sm'
          : 'wf-tab px-4 py-2.5 rounded-full text-sm font-medium transition-all bg-parchment-200 text-espresso-700 hover:bg-parchment-300';
      });
      renderWorkflow();
    }

    function renderWorkflow() {
      const wf = WORKFLOWS[currentWfKey];
      document.getElementById('wf-subtitle').textContent = wf.subtitle;
      document.getElementById('wf-input-view').textContent = wf.input;

      // Render toggleable step rail
      const rail = document.getElementById('wf-steps-rail');
      rail.innerHTML = '';
      wf.steps.forEach(step => {
        const active = enabledSteps.has(step.id);
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = active
          ? 'text-left p-3 rounded-xl border border-saddle-400 bg-saddle-100/75 transition-all shadow-sm'
          : 'text-left p-3 rounded-xl border border-parchment-300 bg-white hover:bg-parchment-100 transition-all opacity-70';
        btn.innerHTML = `
          <div class="flex items-center justify-between gap-2">
            <span class="text-xs font-semibold text-espresso-900">${escapeHtml(step.label)}</span>
            <span class="w-4 h-4 rounded-full text-[10px] flex items-center justify-center font-mono ${active ? 'bg-saddle-500 text-white' : 'bg-parchment-200 text-espresso-600'}">${active ? '✓' : '+'}</span>
          </div>
          <div class="text-[11px] font-mono text-espresso-600 mt-1">${escapeHtml(step.desc)}</div>
        `;
        btn.addEventListener('click', () => {
          if (enabledSteps.has(step.id)) enabledSteps.delete(step.id);
          else enabledSteps.add(step.id);
          renderWorkflow();
        });
        rail.appendChild(btn);
      });

      // Execute enabled pipeline steps on input
      const inLines = wf.input.split('\n');
      let outLines = [...inLines];
      wf.steps.forEach(step => {
        if (enabledSteps.has(step.id)) {
          outLines = step.fn(outLines);
        }
      });
      const outText = outLines.join('\n');
      document.getElementById('wf-output-view').textContent = outText;

      // Telemetry (computed live from exact input/output text)
      const inBytes = wf.input.length;
      const outBytes = outText.length;
      const inTok = Math.ceil(inBytes / 4);
      const outTok = Math.ceil(outBytes / 4);
      const tokDeltaPct = inTok > 0 ? Math.round(((outTok - inTok) / inTok) * 100) : 0;
      const byteDeltaPct = inBytes > 0 ? Math.round(((outBytes - inBytes) / inBytes) * 100) : 0;

      document.getElementById('wf-in-stats').textContent = `${inLines.length} lines · ${inBytes} B · ~${inTok} tok`;
      document.getElementById('wf-out-stats').textContent = `${outLines.length} lines · ${outBytes} B · ~${outTok} tok`;
      document.getElementById('wf-delta-lines').textContent = `${inLines.length} → ${outLines.length}`;
      document.getElementById('wf-delta-bytes').textContent = `${inBytes} B → ${outBytes} B (${byteDeltaPct > 0 ? '+' : ''}${byteDeltaPct}%)`;

      const tokEl = document.getElementById('wf-delta-tokens');
      if (tokDeltaPct > 0) {
        tokEl.textContent = `~${inTok} → ~${outTok} · Expanded (+${tokDeltaPct}%)`;
        tokEl.className = 'text-saddle-600';
      } else if (tokDeltaPct < 0) {
        tokEl.textContent = `~${inTok} → ~${outTok} (${tokDeltaPct}%)`;
        tokEl.className = 'text-sage-600';
      } else {
        tokEl.textContent = `~${inTok} → ~${outTok} (0%)`;
        tokEl.className = 'text-espresso-700';
      }

      document.getElementById('wf-active-count').textContent = `${enabledSteps.size} / ${wf.steps.length} steps active`;
    }

    document.querySelectorAll('.wf-tab').forEach(btn => {
      btn.addEventListener('click', () => selectWorkflow(btn.dataset.wf));
    });

    document.getElementById('wf-run-all').addEventListener('click', () => {
      enabledSteps = new Set(WORKFLOWS[currentWfKey].steps.map(s => s.id));
      renderWorkflow();
    });

    document.getElementById('wf-reset').addEventListener('click', () => {
      enabledSteps = new Set();
      renderWorkflow();
    });

    document.getElementById('wf-copy-btn').addEventListener('click', e => {
      const outText = document.getElementById('wf-output-view').textContent;
      copyToClipboard(outText, 'Copied transformed output!');
      const btn = e.currentTarget;
      btn.textContent = 'Copied!';
      setTimeout(() => { btn.textContent = 'Copy'; }, 1600);
    });

    // ---------- 2b. Complete Command Reference (All 24 Functions) ----------
    const COMMAND_DEMOS = [
      // Cut & Affix (7)
      {
        id: 'cut-first-left', category: 'Cut & Affix', name: 'Cut at first delimiter, keep left',
        desc: 'Removes the delimiter and everything after the first delimiter.',
        paramLabel: 'delimiter', paramDefault: '=', input: 'a=b=c',
        fn: (txt, p) => txt.split('\n').map(l => { const i = p ? l.indexOf(p) : -1; return i >= 0 ? l.slice(0, i) : l; }).join('\n')
      },
      {
        id: 'cut-first-right', category: 'Cut & Affix', name: 'Cut at first delimiter, keep right',
        desc: 'Removes the delimiter and everything before the first delimiter.',
        paramLabel: 'delimiter', paramDefault: '=', input: 'a=b=c',
        fn: (txt, p) => txt.split('\n').map(l => { const i = p ? l.indexOf(p) : -1; return i >= 0 ? l.slice(i + p.length) : l; }).join('\n')
      },
      {
        id: 'cut-last-left', category: 'Cut & Affix', name: 'Cut at last delimiter, keep left',
        desc: 'Removes the delimiter and everything after the last delimiter.',
        paramLabel: 'delimiter', paramDefault: '=', input: 'a=b=c',
        fn: (txt, p) => txt.split('\n').map(l => { const i = p ? l.lastIndexOf(p) : -1; return i >= 0 ? l.slice(0, i) : l; }).join('\n')
      },
      {
        id: 'cut-last-right', category: 'Cut & Affix', name: 'Cut at last delimiter, keep right',
        desc: 'Removes the delimiter and everything before the last delimiter.',
        paramLabel: 'delimiter', paramDefault: '=', input: 'a=b=c',
        fn: (txt, p) => txt.split('\n').map(l => { const i = p ? l.lastIndexOf(p) : -1; return i >= 0 ? l.slice(i + p.length) : l; }).join('\n')
      },
      {
        id: 'append-start', category: 'Cut & Affix', name: 'Append Start',
        desc: 'Prepends the shared value to each line.',
        paramLabel: 'prefix', paramDefault: '-', input: 'a\nb',
        fn: (txt, p) => txt.split('\n').map(l => p + l).join('\n')
      },
      {
        id: 'append-end', category: 'Cut & Affix', name: 'Append End',
        desc: 'Appends the shared value to each line.',
        paramLabel: 'suffix', paramDefault: ';', input: 'a\nb',
        fn: (txt, p) => txt.split('\n').map(l => l + p).join('\n')
      },
      {
        id: 'split-lines', category: 'Cut & Affix', name: 'Split to Lines',
        desc: 'Replaces delimiter occurrences with line breaks; delimiters are preserved on each line except possibly the last.',
        paramLabel: 'delimiter', paramDefault: ',', input: 'a,b,c',
        fn: (txt, p) => p ? txt.split(p).map((part, i, arr) => i < arr.length - 1 ? part + p : part).join('\n') : txt
      },

      // Line Tools (7)
      {
        id: 'trim-both', category: 'Line Tools', name: 'Trim Both',
        desc: 'Removes leading and trailing whitespace from every line.',
        input: 'a \n\tb\t',
        fn: txt => txt.split('\n').map(l => l.trim()).join('\n')
      },
      {
        id: 'trim-left', category: 'Line Tools', name: 'Trim Left',
        desc: 'Removes leading whitespace only.',
        input: 'a \n\tb\t',
        fn: txt => txt.split('\n').map(l => l.replace(/^\s+/, '')).join('\n')
      },
      {
        id: 'trim-right', category: 'Line Tools', name: 'Trim Right',
        desc: 'Removes trailing whitespace only.',
        input: 'a \n\tb\t',
        fn: txt => txt.split('\n').map(l => l.replace(/\s+$/, '')).join('\n')
      },
      {
        id: 'single-line', category: 'Line Tools', name: 'Single Line',
        desc: 'Joins lines into one line without adding a space.',
        input: 'a\nb',
        fn: txt => txt.replace(/\r?\n/g, '')
      },
      {
        id: 'collapse-ws', category: 'Line Tools', name: 'Collapse Whitespace',
        desc: 'Replaces every run of whitespace with one space and trims the ends.',
        input: 'a b\n\n\tc',
        fn: txt => txt.replace(/\s+/g, ' ').trim()
      },
      {
        id: 'to-upper', category: 'Line Tools', name: 'To Upper',
        desc: 'Converts the selected text or document to uppercase.',
        input: 'the cat',
        fn: txt => txt.toUpperCase()
      },
      {
        id: 'to-lower', category: 'Line Tools', name: 'To Lower',
        desc: 'Converts the selected text or document to lowercase.',
        input: 'THE CAT',
        fn: txt => txt.toLowerCase()
      },

      // Encoding (4)
      {
        id: 'b64-enc', category: 'Encoding', name: 'Base64 Encode',
        desc: 'Encodes the selected text or document as Base64.',
        input: 'the cat',
        fn: txt => { try { return btoa(unescape(encodeURIComponent(txt))); } catch { return '[Encoding error]'; } }
      },
      {
        id: 'b64-dec', category: 'Encoding', name: 'Base64 Decode',
        desc: 'Decodes Base64 text in the selection or document.',
        input: 'dGhlIGNhdA==',
        fn: txt => { try { return decodeURIComponent(escape(atob(txt.trim()))); } catch { return '[Invalid Base64]'; } }
      },
      {
        id: 'url-enc', category: 'Encoding', name: 'URL Encode',
        desc: 'Percent-encodes the selected text or document for use in a URL.',
        input: 'the cat',
        fn: txt => encodeURIComponent(txt)
      },
      {
        id: 'url-dec', category: 'Encoding', name: 'URL Decode',
        desc: 'Decodes percent-encoded URL text in the selection or document.',
        input: 'the%20cat',
        fn: txt => { try { return decodeURIComponent(txt); } catch { return '[Invalid percent-encoding]'; } }
      },

      // Lists (5)
      {
        id: 'distinct', category: 'Lists', name: 'Distinct',
        desc: 'Keeps the first occurrence of each line.',
        input: 'a\nb\na',
        fn: txt => Array.from(new Set(txt.split('\n'))).join('\n')
      },
      {
        id: 'duplicate', category: 'Lists', name: 'Duplicate',
        desc: 'Keeps only lines that appear more than once.',
        input: 'a\nb\na',
        fn: txt => {
          const lines = txt.split('\n');
          const counts = {};
          lines.forEach(l => { counts[l] = (counts[l] || 0) + 1; });
          const seen = new Set();
          return lines.filter(l => {
            if (counts[l] > 1 && !seen.has(l)) { seen.add(l); return true; }
            return false;
          }).join('\n');
        }
      },
      {
        id: 'matching', category: 'Lists', name: 'Matching',
        desc: 'Keeps items common to all newline-separated lists (lists separated by a blank line).',
        input: 'cat\nhat\n\ncat',
        fn: txt => {
          const groups = txt.split(/\n\s*\n/).map(g => new Set(g.split('\n').filter(Boolean)));
          if (!groups.length) return '';
          return Array.from(groups[0]).filter(item => groups.every(s => s.has(item))).join('\n');
        }
      },
      {
        id: 'sort-az', category: 'Lists', name: 'Sort A–Z',
        desc: 'Sorts lines from A to Z.',
        input: 'b\na',
        fn: txt => [...txt.split('\n')].sort((a, b) => a.localeCompare(b)).join('\n')
      },
      {
        id: 'sort-za', category: 'Lists', name: 'Sort Z–A',
        desc: 'Sorts lines from Z to A.',
        input: 'b\na',
        fn: txt => [...txt.split('\n')].sort((a, b) => b.localeCompare(a)).join('\n')
      },

      // XML (1)
      {
        id: 'strip-xml-ns', category: 'XML', name: 'Remove XML Namespaces',
        desc: 'Removes namespace declarations and prefixes from XML elements and attributes.',
        input: '<ns:root xmlns:ns="http://x"><ns:child attr="ns:foo"/></ns:root>',
        fn: txt => txt
          .replace(/\s+xmlns(?::[A-Za-z0-9_.-]+)?="[^"]*"/g, '')
          .replace(/\s+xmlns(?::[A-Za-z0-9_.-]+)?='[^']*'/g, '')
          .replace(/(<\/?)[A-Za-z0-9_.-]+:/g, '$1')
      }
    ];

    let activeCmdCat = 'all';
    let activeCmd = COMMAND_DEMOS[0];

    function runActiveCmd() {
      const inVal = document.getElementById('cmd-live-in').value;
      const paramVal = document.getElementById('cmd-param-input').value;
      document.getElementById('cmd-live-out').textContent = activeCmd.fn(inVal, paramVal);
    }

    function selectCmd(cmd) {
      activeCmd = cmd;
      document.getElementById('cmd-active-cat').textContent = cmd.category;
      document.getElementById('cmd-active-name').textContent = cmd.name;
      document.getElementById('cmd-active-desc').textContent = cmd.desc;
      document.getElementById('cmd-live-in').value = cmd.input;

      const wrap = document.getElementById('cmd-param-wrap');
      if (cmd.paramLabel) {
        wrap.classList.remove('hidden');
        document.getElementById('cmd-param-label').textContent = `${cmd.paramLabel}:`;
        document.getElementById('cmd-param-input').value = cmd.paramDefault || '';
      } else {
        wrap.classList.add('hidden');
        document.getElementById('cmd-param-input').value = '';
      }

      runActiveCmd();
      renderCmdPills();
      renderCmdMatrix();
    }

    function renderCmdPills() {
      const bar = document.getElementById('cmd-pill-bar');
      if (!bar) return;
      const items = activeCmdCat === 'all'
        ? COMMAND_DEMOS
        : COMMAND_DEMOS.filter(c => c.category === activeCmdCat);

      bar.innerHTML = '';
      items.forEach(cmd => {
        const isSel = activeCmd.id === cmd.id;
        const pill = document.createElement('button');
        pill.type = 'button';
        pill.textContent = cmd.name;
        pill.className = isSel
          ? 'px-3 py-1.5 rounded-lg text-xs font-medium bg-saddle-500 text-espresso-950 shadow-sm transition-all'
          : 'px-3 py-1.5 rounded-lg text-xs font-medium bg-white border border-parchment-300 text-espresso-700 hover:border-saddle-400 hover:text-espresso-900 transition-all';
        pill.addEventListener('click', () => selectCmd(cmd));
        bar.appendChild(pill);
      });
    }

    function renderCmdMatrix() {
      const tbody = document.getElementById('cmd-matrix-body');
      if (!tbody) return;
      const items = activeCmdCat === 'all'
        ? COMMAND_DEMOS
        : COMMAND_DEMOS.filter(c => c.category === activeCmdCat);

      tbody.innerHTML = items.map(cmd => {
        const out = cmd.fn(cmd.input, cmd.paramDefault || '').replace(/\n/g, ' ↵ ');
        const param = cmd.paramLabel ? `${cmd.paramLabel}=${cmd.paramDefault}` : '—';
        const sel = cmd.id === activeCmd.id ? 'bg-saddle-100/60' : 'hover:bg-parchment-100/80';
        return `
          <tr data-cmd-id="${cmd.id}" class="cursor-pointer transition-colors ${sel}">
            <td class="py-2 px-4 font-medium text-espresso-900">${escapeHtml(cmd.name)}</td>
            <td class="py-2 px-4 font-mono text-[11px] text-saddle-600 whitespace-nowrap">${escapeHtml(cmd.category)}</td>
            <td class="py-2 px-4 font-mono text-[11px] text-espresso-600 whitespace-nowrap">${escapeHtml(param)}</td>
            <td class="py-2 px-4 font-mono text-[11px] text-sage-600 truncate max-w-xs">${escapeHtml(out)}</td>
          </tr>
        `;
      }).join('');

      tbody.querySelectorAll('tr').forEach(row => {
        row.addEventListener('click', () => {
          const found = COMMAND_DEMOS.find(c => c.id === row.dataset.cmdId);
          if (found) selectCmd(found);
        });
      });
    }

    document.querySelectorAll('.cmd-cat-tab').forEach(btn => {
      btn.addEventListener('click', () => {
        activeCmdCat = btn.dataset.cmdCat;
        document.querySelectorAll('.cmd-cat-tab').forEach(b => {
          const active = b === btn;
          b.className = active
            ? 'cmd-cat-tab px-4 py-2 rounded-full text-xs font-medium bg-espresso-900 text-parchment-50 shadow-sm transition-all'
            : 'cmd-cat-tab px-4 py-2 rounded-full text-xs font-medium bg-parchment-200 text-espresso-700 hover:bg-parchment-300 transition-all';
        });
        renderCmdPills();
        renderCmdMatrix();
      });
    });

    const cmdMatrixToggle = document.getElementById('cmd-matrix-toggle');
    if (cmdMatrixToggle) {
      cmdMatrixToggle.addEventListener('click', () => {
        const wrap = document.getElementById('cmd-matrix-wrap');
        const hidden = wrap.classList.toggle('hidden');
        cmdMatrixToggle.textContent = hidden ? 'Compact table view' : 'Hide table view';
      });
    }

    document.querySelectorAll('.cmd-cat-tab').forEach(btn => {
      btn.addEventListener('click', () => {
        activeCmdCat = btn.dataset.cmdCat;
        document.querySelectorAll('.cmd-cat-tab').forEach(b => {
          const active = b === btn;
          b.className = active
            ? 'cmd-cat-tab px-4 py-2 rounded-full text-xs font-medium bg-espresso-900 text-parchment-50 shadow-sm transition-all'
            : 'cmd-cat-tab px-4 py-2 rounded-full text-xs font-medium bg-parchment-200 text-espresso-700 hover:bg-parchment-300 transition-all';
        });
        renderCmdCards();
      });
    });

    document.getElementById('cmd-live-in').addEventListener('input', runActiveCmd);
    document.getElementById('cmd-param-input').addEventListener('input', runActiveCmd);
    document.getElementById('cmd-copy-out').addEventListener('click', e => {
      copyToClipboard(document.getElementById('cmd-live-out').textContent, 'Copied command output!');
      const btn = e.currentTarget;
      btn.textContent = 'Copied!';
      setTimeout(() => { btn.textContent = 'Copy'; }, 1600);
    });

    // ---------- 3. MCP Stdio Server Flow (Live Computed Buffers) ----------
    function estTokens(text) {
      return Math.ceil(text.length / 4);
    }

    // Build realistic raw buffers in JS so every line/byte/token/delta number is 100% real
    function buildMcpDatasets() {
      // 1. wrangle_pipeline: Debug Log Rescue (drop DEBUG/INFO/heartbeat noise)
      const logLines = [];
      for (let i = 1; i <= 150; i++) {
        const sec = String(i % 60).padStart(2, '0');
        const min = String(Math.floor(i / 60)).padStart(2, '0');
        if (i % 15 === 0) {
          logLines.push(`NOISE|worker=0${(i % 4) + 1}| 2026-12-28 08:${min}:${sec} ERROR Timeout on /checkout req_id=${1000 + i}`);
        } else if (i % 3 === 0) {
          logLines.push(`NOISE|worker=0${(i % 4) + 1}| 2026-12-28 08:${min}:${sec} DEBUG Heartbeat check ok latency=12ms`);
        } else {
          logLines.push(`NOISE|worker=0${(i % 4) + 1}| 2026-12-28 08:${min}:${sec} INFO  Processed background job id=${2000 + i}`);
        }
      }
      const logRaw = logLines.join('\n');
      const logOut = logLines
        .filter(l => l.includes('ERROR'))
        .map(l => l.replace(/^.*?\|.*?\|\s*/, ''))
        .join('\n');

      // 2. transform_and_filter: CSV Truncate, Trim & Sort (no SQL wrap step)
      const csvRows = [
        '42,  Alice ,TEMP_JUNK_99',
        ' 7, Bob   ,OLD_IMPORT_X',
        '19,   Cara,DEBUG_ROW_4',
        ' 3,Dan    ,STALE_FLAG_01',
        '28,  Evan ,TEMP_JUNK_12',
        '11, Faye  ,ARCHIVE_ME_0'
      ];
      const csvRaw = csvRows.join('\n');
      const csvOut = csvRows
        .map(l => l.split(',').slice(0, 2).map(s => s.trim()))
        .sort((a, b) => Number(a[0]) - Number(b[0]))
        .map(([id, name]) => `${id}, ${name}`)
        .join('\n');

      // 3. sort_and_dedupe: Repeated endpoint URLs with query junk
      const urlSeed = [
        'https://api.example.com/v1/users?debug=1&token=abc',
        'https://api.example.com/v1/orders?page=2&sort=desc',
        'https://api.example.com/v1/health?nocache=true',
        'https://api.example.com/v1/billing?trace=99'
      ];
      const urlRawLines = [];
      for (let i = 0; i < 40; i++) {
        urlRawLines.push(urlSeed[i % urlSeed.length]);
      }
      const urlRaw = urlRawLines.join('\n');
      const urlOut = Array.from(new Set(urlRawLines.map(u => u.split('?')[0].trim()))).sort().join('\n');

      function packTool(raw, out, name, id, reqArgs) {
        const rawLines = raw.split('\n').length;
        const outLines = out.split('\n').length;
        const beforeTok = estTokens(raw);
        const afterTok = estTokens(out);
        const deltaPct = beforeTok > 0 ? Math.round(((afterTok - beforeTok) / beforeTok) * 100) : 0;
        const previewLine = out.split('\n')[0] || '';
        return {
          rawMeta: `${rawLines.toLocaleString()} lines · ${raw.length.toLocaleString()} B · ~${beforeTok.toLocaleString()} tok`,
          cleanMeta: `${outLines.toLocaleString()} lines · ${out.length.toLocaleString()} B · ~${afterTok.toLocaleString()} tok`,
          before: beforeTok,
          after: afterTok,
          deltaPct,
          req: JSON.stringify({
            jsonrpc: '2.0',
            id,
            method: 'tools/call',
            params: { name, arguments: reqArgs }
          }, null, 2),
          res: JSON.stringify({
            jsonrpc: '2.0',
            id,
            result: {
              inputLines: rawLines,
              outputLines: outLines,
              inputBytes: raw.length,
              outputBytes: out.length,
              estTokensBefore: beforeTok,
              estTokensAfter: afterTok,
              deltaPct: `${deltaPct > 0 ? '+' : ''}${deltaPct}%`,
              content: previewLine + (outLines > 1 ? `\n... (+${outLines - 1} lines)` : '')
            }
          }, null, 2)
        };
      }

      return {
        wrangle_pipeline: packTool(logRaw, logOut, 'wrangle_pipeline', 7, {
          path: 'logs/production-dump.log',
          steps: [
            { op: 'filter_contains', value: 'ERROR' },
            { op: 'truncate_before', delimiter: '2026-' },
            { op: 'sort_timestamp', order: 'asc' }
          ]
        }),
        transform_and_filter: packTool(csvRaw, csvOut, 'transform_and_filter', 12, {
          path: 'exports/users-raw.csv',
          steps: [
            { op: 'truncate_last_column', delimiter: ',' },
            { op: 'trim_lines' },
            { op: 'sort_numeric_column', index: 0 }
          ]
        }),
        sort_and_dedupe: packTool(urlRaw, urlOut, 'sort_and_dedupe', 19, {
          path: 'config/endpoints-raw.txt',
          truncateAfter: '?',
          sort: 'asc',
          dedupe: true
        })
      };
    }

    const MCP_TOOLS = buildMcpDatasets();

    function runMcp(key) {
      document.querySelectorAll('.mcp-tab').forEach(b => {
        const active = b.dataset.mcp === key;
        b.className = active
          ? 'mcp-tab px-4 py-2 rounded-full text-xs font-mono font-medium bg-saddle-500 text-espresso-950 transition-all'
          : 'mcp-tab px-4 py-2 rounded-full text-xs font-mono font-medium bg-white/[0.08] text-parchment-200 border border-white/15 hover:bg-white/[0.14] transition-all';
      });

      const p1 = document.getElementById('mcp-pkt-1');
      const p2 = document.getElementById('mcp-pkt-2');
      const p3 = document.getElementById('mcp-pkt-3');
      [p1, p2, p3].filter(Boolean).forEach(p => { p.classList.remove('packet-run'); void p.offsetWidth; });

      const statusEl = document.getElementById('mcp-status-text');
      if (statusEl) statusEl.textContent = `stdio · ${key}`;
      if (p1) p1.classList.add('packet-run');
      if (p2) setTimeout(() => p2.classList.add('packet-run'), 220);
      if (p3) setTimeout(() => p3.classList.add('packet-run'), 440);
      setTimeout(() => {
        const d = MCP_TOOLS[key];
        document.getElementById('mcp-raw-meta').textContent = d.rawMeta;
        document.getElementById('mcp-clean-meta').textContent = d.cleanMeta;
        document.getElementById('mcp-tok-before').textContent = `~${d.before.toLocaleString()}`;
        document.getElementById('mcp-tok-after').textContent = `~${d.after.toLocaleString()}`;

        const labelEl = document.getElementById('mcp-delta-label');
        const pctEl = document.getElementById('mcp-tok-pct');
        const barEl = document.getElementById('mcp-tok-bar');

        if (d.deltaPct < 0) {
          labelEl.textContent = 'Est. Tokens Reduced';
          pctEl.textContent = `${d.deltaPct}%`;
          pctEl.className = 'text-sage-300 font-semibold';
          barEl.className = 'h-full rounded-full bg-gradient-to-r from-saddle-500 to-sage-400 transition-all duration-700';
          barEl.style.width = `${Math.abs(d.deltaPct)}%`;
        } else {
          labelEl.textContent = 'Est. Tokens Delta';
          pctEl.textContent = `Expanded (+${d.deltaPct}%)`;
          pctEl.className = 'text-saddle-300 font-semibold';
          barEl.className = 'h-full rounded-full bg-gradient-to-r from-saddle-500 to-saddle-300 transition-all duration-700';
          barEl.style.width = '100%';
        }

        document.getElementById('mcp-req').textContent = d.req;
        document.getElementById('mcp-res').textContent = d.res;
        document.getElementById('mcp-status-text').textContent = 'stdio · complete';
      }, 560);
    }

    document.querySelectorAll('.mcp-tab').forEach(btn => {
      btn.addEventListener('click', () => runMcp(btn.dataset.mcp));
    });

    // ---------- 4. Quick Install Tabs ----------
    const INSTALL_SNIPPETS = {
      vscode: `# VS Code Quick Open (Ctrl+P / Cmd+P)
ext install LukeLiukonen.linewrangler

# Or via terminal CLI
code --install-extension LukeLiukonen.linewrangler`,
      openvsx: `# Open VSX compatible editors (Cursor, VSCodium, Windsurf)
codium --install-extension LukeLiukonen.linewrangler

# Publisher / Extension ID
LukeLiukonen.linewrangler`,
      mcp: `{
  "mcpServers": {
    "linewrangler": {
      "command": "node",
      "args": ["<path-to-linewrangler>/dist/mcp-server.js"],
      "transport": "stdio"
    }
  }
}`
    };

    let activeInstall = 'vscode';
    function setInstall(key) {
      activeInstall = key;
      document.querySelectorAll('.install-tab').forEach(b => {
        const active = b.dataset.install === key;
        b.className = active
          ? 'install-tab px-4 py-2.5 text-xs font-medium rounded-t-lg border-b-2 border-saddle-400 text-parchment-50 bg-espresso-950'
          : 'install-tab px-4 py-2.5 text-xs font-medium rounded-t-lg border-b-2 border-transparent text-parchment-400 hover:text-parchment-100';
      });
      document.getElementById('install-code').textContent = INSTALL_SNIPPETS[key];
    }

    document.querySelectorAll('.install-tab').forEach(btn => {
      btn.addEventListener('click', () => setInstall(btn.dataset.install));
    });

    document.getElementById('copy-install-btn').addEventListener('click', e => {
      copyToClipboard(INSTALL_SNIPPETS[activeInstall], 'Copied snippet!');
      const btn = e.currentTarget;
      btn.textContent = 'Copied!';
      setTimeout(() => { btn.textContent = 'Copy'; }, 1600);
    });

    // ---------- Init ----------
    window.addEventListener('DOMContentLoaded', () => {
      selectWorkflow('csv-sql');
      selectCmd(COMMAND_DEMOS[0]);
      runMcp('wrangle_pipeline');
      setInstall('vscode');
    });