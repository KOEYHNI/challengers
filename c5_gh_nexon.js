/* 정적 호스팅(GitHub Pages)용 넥슨 Open API 직접 조회 fallback + api/img 프록시 자동 해제 */
(function (root) {
  var BASE = "https://open.api.nexon.com/maplestory/v1/";
  var IS_STATIC = typeof location !== "undefined" && (/\.github\.io$/i.test(location.hostname || "") || /\.pages\.dev$/i.test(location.hostname || ""));

  function unwrapProxyImg(img) {
    if (!img || !img.getAttribute) return;
    var src = img.getAttribute("src") || "";
    var idx = src.indexOf("api/img?url=");
    if (idx < 0) return;
    try {
      var raw = decodeURIComponent(src.slice(idx + 12));
      if (/^https?:\/\//i.test(raw)) img.setAttribute("src", raw);
    } catch (e) {}
  }

  function scanProxyImgs(node) {
    if (!IS_STATIC || !node || !node.querySelectorAll) return;
    if (node.tagName === "IMG") unwrapProxyImg(node);
    var imgs = node.querySelectorAll('img[src*="api/img?url="]');
    for (var i = 0; i < imgs.length; i++) unwrapProxyImg(imgs[i]);
  }

  if (IS_STATIC && typeof document !== "undefined" && typeof MutationObserver !== "undefined") {
    var startObs = function () {
      scanProxyImgs(document);
      var mo = new MutationObserver(function (muts) {
        for (var i = 0; i < muts.length; i++) {
          var m = muts[i];
          if (m.type === "attributes" && m.target && m.target.tagName === "IMG") unwrapProxyImg(m.target);
          else if (m.addedNodes) {
            for (var j = 0; j < m.addedNodes.length; j++) scanProxyImgs(m.addedNodes[j]);
          }
        }
      });
      mo.observe(document.documentElement, { childList: true, subtree: true, attributes: true, attributeFilter: ["src"] });
    };
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", startObs);
    else startObs();
  }

  function num(v) {
    var n = Number(String(v == null ? "" : v).replace(/,/g, ""));
    return isFinite(n) ? n : 0;
  }
  function getJson(path, key) {
    return fetch(BASE + path, { headers: { "x-nxopen-api-key": key } }).then(function (r) {
      return r.json().then(function (j) {
        if (!r.ok) {
          var err = new Error((j && j.error && j.error.message) || ("HTTP " + r.status));
          err.httpStatus = r.status;
          err.nexonCode = j && j.error && j.error.name;
          throw err;
        }
        return j;
      });
    });
  }
  function safeJson(path, key) {
    return getJson(path, key).catch(function () { return {}; });
  }
  function parseStat(statObj) {
    var out = {};
    var rows = (statObj && statObj.final_stat) || [];
    for (var i = 0; i < rows.length; i++) {
      var k = rows[i].stat_name;
      if (k) out[k] = num(rows[i].stat_value);
    }
    return {
      combat_power: out["전투력"] || 0,
      str: out["STR"] || 0, dex: out["DEX"] || 0, int: out["INT"] || 0, luk: out["LUK"] || 0,
      hp: out["HP"] || 0,
      arcane_force: out["아케인포스"] || 0,
      authentic_force: out["어센틱포스"] || 0,
      boss_dmg: out["보스 몬스터 데미지"] || 0,
      ignore_def: out["방어율 무시"] || 0,
      crit_dmg: out["크리티컬 데미지"] || 0,
      dmg: out["데미지"] || 0,
      final_dmg: out["최종 데미지"] || 0
    };
  }
  function parseSymbols(symObj) {
    var out = { arcane: [], authentic: [], grand: [] };
    var rows = (symObj && symObj.symbol) || [];
    for (var i = 0; i < rows.length; i++) {
      var s = rows[i] || {};
      var nm = s.symbol_name || "";
      var short = nm.indexOf(":") >= 0 ? nm.split(":").pop().trim() : nm;
      var rec = {
        name: short,
        level: num(s.symbol_level),
        icon: s.symbol_icon || "",
        force: num(s.symbol_force),
        growth: num(s.symbol_growth_count),
        require: num(s.symbol_require_growth_count)
      };
      if (nm.indexOf("아케인심볼") >= 0) out.arcane.push(rec);
      else if (nm.indexOf("그랜드 어센틱심볼") >= 0) out.grand.push(rec);
      else if (nm.indexOf("어센틱심볼") >= 0) out.authentic.push(rec);
    }
    return out;
  }
  function collectIcons(skObj, map) {
    var rows = (skObj && skObj.character_skill) || [];
    var list = [];
    for (var i = 0; i < rows.length; i++) {
      var s = rows[i] || {};
      if (s.skill_name) {
        if (s.skill_icon && !map[s.skill_name]) map[s.skill_name] = s.skill_icon;
        list.push({ name: s.skill_name, level: num(s.skill_level), icon: s.skill_icon || "" });
      }
    }
    return list;
  }
  function parseDrink(sk0) {
    var rows = (sk0 && sk0.character_skill) || [];
    var found = [];
    for (var i = 0; i < rows.length; i++) {
      var s = rows[i] || {};
      var nm = s.skill_name || "";
      if (nm.indexOf("보약") >= 0 || nm.indexOf("드링크") >= 0) {
        found.push({ name: nm, level: num(s.skill_level), effect: String(s.skill_effect || "").replace(/[\r\n]+/g, " · ") });
      }
    }
    if (!found.length) return { found: false, name: "", level: 0, max_level: 6, effect: "", lines: [] };
    return { found: true, name: found[0].name, level: found[0].level, max_level: 6, effect: found[0].effect, lines: found };
  }
  root.CH5_STATIC_CHAR = function (name, key) {
    if (!key) return Promise.reject(new Error("NO_KEY"));
    return getJson("id?character_name=" + encodeURIComponent(name), key).then(function (idRes) {
      var ocid = idRes && idRes.ocid;
      if (!ocid) throw new Error("NOT_FOUND");
      var q = "?ocid=" + encodeURIComponent(ocid);
      return Promise.all([
        getJson("character/basic" + q, key),
        safeJson("character/stat" + q, key),
        safeJson("character/item-equipment" + q, key),
        safeJson("character/symbol-equipment" + q, key),
        safeJson("character/hexamatrix" + q, key),
        safeJson("character/ability" + q, key),
        safeJson("character/link-skill" + q, key),
        safeJson("character/skill" + q + "&character_skill_grade=0", key),
        safeJson("character/skill" + q + "&character_skill_grade=4", key),
        safeJson("character/skill" + q + "&character_skill_grade=5", key),
        safeJson("character/skill" + q + "&character_skill_grade=6", key)
      ]).then(function (res) {
        var basic = res[0] || {}, stat = res[1] || {}, equip = res[2] || {}, sym = res[3] || {};
        var hexa = res[4] || {}, ab = res[5] || {}, lk = res[6] || {};
        var sk0 = res[7] || {}, sk4 = res[8] || {}, sk5 = res[9] || {}, sk6 = res[10] || {};
        var stats = parseStat(stat);
        var skillIcons = {};
        collectIcons(sk0, skillIcons);
        collectIcons(sk4, skillIcons);
        var skills5 = collectIcons(sk5, skillIcons);
        var skills6 = collectIcons(sk6, skillIcons);
        var lkRows = (lk && lk.character_link_skill) || [];
        for (var li = 0; li < lkRows.length; li++) {
          var l = lkRows[li] || {};
          if (l.skill_name && l.skill_icon && !skillIcons[l.skill_name]) skillIcons[l.skill_name] = l.skill_icon;
        }
        var cores = [], totalLv = 0;
        var hrows = (hexa && hexa.character_hexa_core_equipment) || [];
        for (var i = 0; i < hrows.length; i++) {
          var c = hrows[i] || {};
          var clv = num(c.hexa_core_level);
          if (c.hexa_core_name) {
            totalLv += clv;
            cores.push({ name: c.hexa_core_name, level: clv, type: c.hexa_core_type || "", icon: skillIcons[c.hexa_core_name] || "" });
          }
        }
        var abList = [];
        var arows = (ab && ab.ability_info) || [];
        for (var j = 0; j < arows.length; j++) {
          if (arows[j] && arows[j].ability_value) abList.push(arows[j].ability_value);
        }
        return {
          ok: true,
          source: "static-nexon",
          name: basic.character_name || name,
          world: basic.world_name || "",
          job: basic.character_class || "",
          level: num(basic.character_level),
          exp: num(basic.character_exp_rate),
          image: basic.character_image || "",
          guild: basic.character_guild_name || "",
          combat: stats.combat_power || 0,
          combat_basis: "equipped",
          stats: stats,
          preset: { no: num(equip.preset_no) || 1, available: [1, 2, 3], items: 0 },
          items: [],
          symbols: parseSymbols(sym),
          hexa: { cores: cores.length, level_sum: totalLv, list: cores },
          ability: { grade: ab.ability_grade || "", lines: abList },
          skill_icons: skillIcons,
          skills5: skills5,
          skills6: skills6,
          drink: parseDrink(sk0),
          scheduler: { cleared: [] },
          liberation: {}
        };
      });
    });
  };
})(typeof window !== "undefined" ? window : globalThis);
