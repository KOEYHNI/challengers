/* 정적 호스팅(GitHub Pages)용 넥슨 Open API 직접 조회 fallback */
(function (root) {
  var BASE = "https://open.api.nexon.com/maplestory/v1/";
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
  function parseSkills(skObj) {
    var out = [];
    var rows = (skObj && skObj.character_skill) || [];
    for (var i = 0; i < rows.length; i++) {
      var s = rows[i] || {};
      if (s.skill_name) out.push({ name: s.skill_name, level: num(s.skill_level), icon: s.skill_icon || "" });
    }
    return out;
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
        safeJson("character/skill" + q + "&character_skill_grade=0", key),
        safeJson("character/skill" + q + "&character_skill_grade=5", key),
        safeJson("character/skill" + q + "&character_skill_grade=6", key)
      ]).then(function (res) {
        var basic = res[0] || {}, stat = res[1] || {}, equip = res[2] || {}, sym = res[3] || {};
        var hexa = res[4] || {}, ab = res[5] || {}, sk0 = res[6] || {}, sk5 = res[7] || {}, sk6 = res[8] || {};
        var cores = [], totalLv = 0;
        var hrows = (hexa && hexa.character_hexa_core_equipment) || [];
        for (var i = 0; i < hrows.length; i++) {
          var c = hrows[i] || {};
          var clv = num(c.hexa_core_level);
          if (c.hexa_core_name) {
            totalLv += clv;
            cores.push({ name: c.hexa_core_name, level: clv, type: c.hexa_core_type || "" });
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
          stats: parseStat(stat),
          preset: { no: num(equip.preset_no), items: [] },
          symbols: parseSymbols(sym),
          hexa: { count: cores.length, total_cores: cores.length, total_lv: totalLv, cores: cores },
          ability: abList,
          skills5: parseSkills(sk5),
          skills6: parseSkills(sk6),
          drink: parseDrink(sk0),
          scheduler: { cleared: [] },
          liberation: {}
        };
      });
    });
  };
})(typeof window !== "undefined" ? window : globalThis);
