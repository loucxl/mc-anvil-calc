// Minecraft Enchantment Ordering Tool (static GitHub Pages)
// - Fixed DP (can actually apply books to item)
// - Uses correct "from book" multipliers (Java) from Anvil mechanics table
// - Enforces 40-level cap per operation unless "Ignore cap" is checked

const ENCHANTS = [
  // id, name, max, bookMultiplier, appliesTo tags
  {id:"protection", name:"Protection", max:4, book:1, tags:["armor"]},
  {id:"fire_protection", name:"Fire Protection", max:4, book:1, tags:["armor"]},
  {id:"blast_protection", name:"Blast Protection", max:4, book:2, tags:["armor"]},
  {id:"projectile_protection", name:"Projectile Protection", max:4, book:1, tags:["armor"]},
  {id:"feather_falling", name:"Feather Falling", max:4, book:1, tags:["boots"]},
  {id:"thorns", name:"Thorns", max:3, book:4, tags:["armor"]},
  {id:"respiration", name:"Respiration", max:3, book:2, tags:["helmet"]},
  {id:"depth_strider", name:"Depth Strider", max:3, book:2, tags:["boots"]},
  {id:"aqua_affinity", name:"Aqua Affinity", max:1, book:2, tags:["helmet"]},
  {id:"frost_walker", name:"Frost Walker", max:2, book:2, tags:["boots"]},

  {id:"sharpness", name:"Sharpness", max:5, book:1, tags:["sword","axe"]},
  {id:"smite", name:"Smite", max:5, book:1, tags:["sword","axe"]},
  {id:"bane", name:"Bane of Arthropods", max:5, book:1, tags:["sword","axe"]},
  {id:"knockback", name:"Knockback", max:2, book:1, tags:["sword"]},
  {id:"fire_aspect", name:"Fire Aspect", max:2, book:2, tags:["sword"]},
  {id:"looting", name:"Looting", max:3, book:2, tags:["sword"]},
  {id:"sweeping", name:"Sweeping Edge", max:3, book:2, tags:["sword"]},

  {id:"efficiency", name:"Efficiency", max:5, book:1, tags:["tool"]},
  {id:"unbreaking", name:"Unbreaking", max:3, book:1, tags:["all"]},
  {id:"silk_touch", name:"Silk Touch", max:1, book:4, tags:["tool"]},
  {id:"fortune", name:"Fortune", max:3, book:2, tags:["tool"]},

  {id:"power", name:"Power", max:5, book:1, tags:["bow"]},
  {id:"punch", name:"Punch", max:2, book:2, tags:["bow"]},
  {id:"flame", name:"Flame", max:1, book:2, tags:["bow"]},
  {id:"infinity", name:"Infinity", max:1, book:4, tags:["bow"]},

  {id:"luck_of_the_sea", name:"Luck of the Sea", max:3, book:2, tags:["rod"]},
  {id:"lure", name:"Lure", max:3, book:2, tags:["rod"]},

  {id:"mending", name:"Mending", max:1, book:2, tags:["all"]},
  {id:"curse_binding", name:"Curse of Binding", max:1, book:4, tags:["armor"]},
  {id:"curse_vanishing", name:"Curse of Vanishing", max:1, book:4, tags:["all"]},

  {id:"impaling", name:"Impaling", max:5, book:1, tags:["trident"]},
  {id:"riptide", name:"Riptide", max:3, book:2, tags:["trident"]},
  {id:"loyalty", name:"Loyalty", max:3, book:1, tags:["trident"]},
  {id:"channeling", name:"Channeling", max:1, book:4, tags:["trident"]},

  {id:"multishot", name:"Multishot", max:1, book:2, tags:["crossbow"]},
  {id:"piercing", name:"Piercing", max:4, book:1, tags:["crossbow"]},
  {id:"quick_charge", name:"Quick Charge", max:3, book:1, tags:["crossbow"]},

  {id:"soul_speed", name:"Soul Speed", max:3, book:4, tags:["boots"]},
  {id:"swift_sneak", name:"Swift Sneak", max:3, book:4, tags:["leggings"]},
];

const ITEMS = [
  {id:"bow", name:"Bow", tags:["bow","all"]},
  {id:"crossbow", name:"Crossbow", tags:["crossbow","all"]},
  {id:"sword", name:"Sword", tags:["sword","all"]},
  {id:"axe", name:"Axe", tags:["axe","tool","all"]},
  {id:"pickaxe", name:"Pickaxe", tags:["tool","all"]},
  {id:"shovel", name:"Shovel", tags:["tool","all"]},
  {id:"hoe", name:"Hoe", tags:["tool","all"]},
  {id:"rod", name:"Fishing Rod", tags:["rod","all"]},
  {id:"trident", name:"Trident", tags:["trident","all"]},
  {id:"helmet", name:"Helmet", tags:["armor","helmet","all"]},
  {id:"chestplate", name:"Chestplate", tags:["armor","all"]},
  {id:"leggings", name:"Leggings", tags:["armor","leggings","all"]},
  {id:"boots", name:"Boots", tags:["armor","boots","all"]},
];

// incompatibility groups (common Java rules)
const INCOMPAT_GROUPS = [
  {label:"Protection types can't be combined.", ids:["protection","fire_protection","blast_protection","projectile_protection"]},
  {label:"Sharpness/Smite/Bane are mutually exclusive.", ids:["sharpness","smite","bane"]},
];
const INCOMPAT_PAIRS = [
  {label:"Silk Touch and Fortune can't be combined.", a:"silk_touch", b:"fortune"},
  {label:"Depth Strider and Frost Walker can't be combined.", a:"depth_strider", b:"frost_walker"},
  {label:"Infinity and Mending can't be combined on a bow.", a:"infinity", b:"mending"},
  {label:"Multishot and Piercing can't be combined.", a:"multishot", b:"piercing"},
];
// Trident special: riptide vs loyalty/channeling
const RIPTIDE_BLOCKS = ["loyalty","channeling"];

const els = {
  itemSelect: document.getElementById("itemSelect"),
  enchantList: document.getElementById("enchantList"),
  allowIncompat: document.getElementById("allowIncompat"),
  ignoreCap: document.getElementById("ignoreCap"),
  warning: document.getElementById("warning"),
  calcBtn: document.getElementById("calcBtn"),
  resetBtn: document.getElementById("resetBtn"),
  resultHeader: document.getElementById("resultHeader"),
  resultMeta: document.getElementById("resultMeta"),
  resultSteps: document.getElementById("resultSteps"),
  resultNote: document.getElementById("resultNote"),
};

let state = {
  itemId: "bow",
  levels: {}, // enchantId -> level
};

init();

function init(){
  // items dropdown
  for(const it of ITEMS){
    const o = document.createElement("option");
    o.value = it.id;
    o.textContent = it.name;
    els.itemSelect.appendChild(o);
  }
  els.itemSelect.value = state.itemId;
  els.itemSelect.addEventListener("change", () => {
    state.itemId = els.itemSelect.value;
    state.levels = {};
    renderEnchantList();
    clearResults();
    setWarning("");
  });

  els.calcBtn.addEventListener("click", run);
  els.resetBtn.addEventListener("click", () => {
    state.levels = {};
    renderEnchantList();
    clearResults();
    setWarning("");
  });

  els.allowIncompat.addEventListener("change", () => {
    // re-check conflicts visually
    renderEnchantList();
    clearResults();
    setWarning("");
  });

  renderEnchantList();
  clearResults();
}

function clearResults(){
  els.resultHeader.innerHTML = `Select enchantments on the left, then click <strong>Calculate</strong>.`;
  els.resultMeta.textContent = "";
  els.resultSteps.innerHTML = "";
  els.resultNote.textContent = "";
}

function setWarning(msg){
  if(!msg){
    els.warning.hidden = true;
    els.warning.textContent = "";
    return;
  }
  els.warning.hidden = false;
  els.warning.textContent = msg;
}

function priorPenalty(uses){
  return (2 ** uses) - 1;
}

function roman(n){
  const r = ["","I","II","III","IV","V"];
  return r[n] || String(n);
}

function itemEnchantList(itemId){
  const item = ITEMS.find(i => i.id === itemId);
  const tags = new Set(item.tags);
  return ENCHANTS
    .filter(e => e.tags.includes("all") || e.tags.some(t => tags.has(t)))
    .slice()
    .sort((a,b) => a.name.localeCompare(b.name));
}

function renderEnchantList(){
  els.enchantList.innerHTML = "";
  const list = itemEnchantList(state.itemId);

  // get conflicts (if not allowed)
  const chosenIds = Object.entries(state.levels).filter(([,lvl]) => lvl > 0).map(([id]) => id);
  const conflicts = els.allowIncompat.checked ? [] : findConflicts(new Set(chosenIds));

  for(const e of list){
    const row = document.createElement("div");
    row.className = "enchantRow";
    row.dataset.eid = e.id;

    if(conflicts.hit.has(e.id)) row.classList.add("conflict");

    const left = document.createElement("div");
    left.innerHTML = `
      <div class="enchantName">${e.name}</div>
      <div class="enchantSub">Max ${roman(e.max)} • Book cost ×${e.book}</div>
    `;

    const right = document.createElement("div");
    right.className = "levelBtns";

    const clear = mkLevelBtn(e.id, 0, "×");
    clear.classList.add("clear");
    right.appendChild(clear);

    for(let lvl=1; lvl<=e.max; lvl++){
      right.appendChild(mkLevelBtn(e.id, lvl, String(lvl)));
    }

    row.appendChild(left);
    row.appendChild(right);
    els.enchantList.appendChild(row);

    setActiveButtons(e.id, state.levels[e.id] || 0);
  }

  if(conflicts.message){
    setWarning(conflicts.message);
  }
}

function mkLevelBtn(eid, lvl, label){
  const b = document.createElement("button");
  b.type = "button";
  b.className = "lvl";
  b.dataset.eid = eid;
  b.dataset.lvl = String(lvl);
  b.textContent = label;
  b.addEventListener("click", () => {
    state.levels[eid] = lvl;
    setActiveButtons(eid, lvl);
    // update conflict highlights
    renderEnchantList();
    clearResults();
  });
  return b;
}

function setActiveButtons(eid, lvl){
  const btns = els.enchantList.querySelectorAll(`.lvl[data-eid="${eid}"]`);
  btns.forEach(b => b.classList.toggle("active", Number(b.dataset.lvl) === lvl));
}

function findConflicts(set){
  const hit = new Set();

  for(const g of INCOMPAT_GROUPS){
    const present = g.ids.filter(id => set.has(id));
    if(present.length > 1){
      present.forEach(x => hit.add(x));
      return {message:g.label, hit};
    }
  }

  for(const p of INCOMPAT_PAIRS){
    if(set.has(p.a) && set.has(p.b)){
      hit.add(p.a); hit.add(p.b);
      return {message:p.label, hit};
    }
  }

  if(set.has("riptide")){
    const bad = RIPTIDE_BLOCKS.filter(x => set.has(x));
    if(bad.length){
      hit.add("riptide"); bad.forEach(x => hit.add(x));
      return {message:"Riptide can't be combined with Loyalty or Channeling.", hit};
    }
  }

  return {message:"", hit};
}

function run(){
  const optMode = document.querySelector('input[name="optMode"]:checked')?.value || "levels";
  const ignoreCap = els.ignoreCap.checked;
  const allowIncompat = els.allowIncompat.checked;

  const list = itemEnchantList(state.itemId);
  const chosen = list
    .map(e => ({...e, level: Number(state.levels[e.id] || 0)}))
    .filter(e => e.level > 0);

  if(chosen.length === 0){
    setWarning("Pick at least one enchantment.");
    clearResults();
    return;
  }

  if(!allowIncompat){
    const c = findConflicts(new Set(chosen.map(x => x.id)));
    if(c.message){
      setWarning(c.message);
      clearResults();
      renderEnchantList();
      return;
    }
  }
  setWarning("");

  const t0 = performance.now();
  const sol = solveOptimal(chosen, optMode, ignoreCap);
  const ms = Math.max(0, performance.now() - t0);

  if(!sol){
    els.resultHeader.textContent = "No valid solution found.";
    els.resultMeta.textContent = ignoreCap
      ? "Try removing incompatible enchants."
      : "Try enabling “Ignore 40-level cap (Creative)” or remove some enchants.";
    els.resultSteps.innerHTML = "";
    return;
  }

  renderSolution(sol, chosen, optMode, ms, ignoreCap);
}

/* -----------------------
   Optimiser (DP over sets)
   -----------------------
   We assume each selected enchant comes from a single max-level book (0 anvil uses).
   We find the cheapest way to:
     1) merge books into combined books
     2) apply combined books to the item
*/
function solveOptimal(chosen, optMode, ignoreCap){
  const n = chosen.length;
  if(n > 18) {
    // keep things responsive for GitHub pages
    // (can be raised later with more optimisation)
    return null;
  }

  const full = (1 << n) - 1;

  const names = chosen.map(e => e.name);
  const levels = chosen.map(e => e.level);
  const val = chosen.map(e => e.level * e.book); // Java "from book" multipliers

  const value = new Array(1 << n).fill(0);
  for(let mask=1; mask<=full; mask++){
    const lsb = mask & -mask;
    const idx = Math.log2(lsb) | 0;
    value[mask] = value[mask ^ lsb] + val[idx];
  }

  // dpBook[mask] : Map<uses, node>
  const dpBook = new Array(1<<n).fill(null).map(() => new Map());
  for(let i=0;i<n;i++){
    dpBook[1<<i].set(0, node("book", 1<<i, 0, 0, null));
  }

  // build books
  for(let mask=1; mask<=full; mask++){
    if((mask & (mask-1)) === 0) continue;

    const best = dpBook[mask];

    for(let A = (mask-1) & mask; A>0; A = (A-1) & mask){
      const B = mask ^ A;
      if(!B) continue;
      if(A > B) continue;

      for(const [useA, solA] of dpBook[A]){
        for(const [useB, solB] of dpBook[B]){
          // target=A, sacrifice=B
          tryMergeBooks(best, solA, solB, value, ignoreCap);
          // target=B, sacrifice=A
          tryMergeBooks(best, solB, solA, value, ignoreCap);
        }
      }
    }
  }

  // dpItem[mask] : Map<uses, node>  (mask = enchants currently on item)
  const dpItem = new Array(1<<n).fill(null).map(() => new Map());
  dpItem[0].set(0, node("item", 0, 0, 0, null));

  // build item states (FIXED: include T = mask as a valid submask)
  for(let mask=1; mask<=full; mask++){
    const best = dpItem[mask];

    for(let T = mask; T>0; T = (T-1) & mask){
      const prev = mask ^ T;

      for(const [usePrev, solPrev] of dpItem[prev]){
        for(const [useBook, solBook] of dpBook[T]){
          const stepCost = priorPenalty(usePrev) + priorPenalty(useBook) + value[T];
          if(!ignoreCap && stepCost >= 40) continue;

          const newUses = Math.max(usePrev, useBook) + 1;
          const total = solPrev.cost + solBook.cost + stepCost;

          const cand = node("item", mask, newUses, total, {
            type:"APPLY",
            target: solPrev,
            sacrifice: solBook,
            stepCost
          });

          const cur = best.get(newUses);
          if(!cur || cand.cost < cur.cost){
            best.set(newUses, cand);
          }
        }
      }
    }
  }

  const finals = dpItem[full];
  if(finals.size === 0) return null;

  let best = null;
  for(const sol of finals.values()){
    if(!best) best = sol;
    else if(optMode === "uses"){
      if(sol.uses < best.uses || (sol.uses === best.uses && sol.cost < best.cost)) best = sol;
    } else {
      if(sol.cost < best.cost || (sol.cost === best.cost && sol.uses < best.uses)) best = sol;
    }
  }

  best._names = names;
  best._levels = levels;
  best._value = value;
  return best;
}

function tryMergeBooks(bestMap, targetSol, sacrificeSol, value, ignoreCap){
  const newMask = targetSol.mask | sacrificeSol.mask;
  const stepCost = priorPenalty(targetSol.uses) + priorPenalty(sacrificeSol.uses) + value[sacrificeSol.mask];
  if(!ignoreCap && stepCost >= 40) return;

  const newUses = Math.max(targetSol.uses, sacrificeSol.uses) + 1;
  const total = targetSol.cost + sacrificeSol.cost + stepCost;

  const cand = node("book", newMask, newUses, total, {
    type:"MERGE",
    target: targetSol,
    sacrifice: sacrificeSol,
    stepCost
  });

  const cur = bestMap.get(newUses);
  if(!cur || cand.cost < cur.cost){
    bestMap.set(newUses, cand);
  }
}

function node(kind, mask, uses, cost, op){
  return {kind, mask, uses, cost, op};
}

function collectSteps(sol, out=[]){
  if(!sol.op) return out;
  collectSteps(sol.op.target, out);
  collectSteps(sol.op.sacrifice, out);
  out.push({
    type: sol.op.type,
    target: sol.op.target,
    sacrifice: sol.op.sacrifice,
    stepCost: sol.op.stepCost,
    result: sol
  });
  return out;
}

function maskList(mask, names, levels){
  const parts = [];
  for(let i=0;i<names.length;i++){
    if(mask & (1<<i)) parts.push(`${names[i]} ${roman(levels[i])}`);
  }
  return parts.join(", ");
}

function renderSolution(finalSol, chosen, optMode, ms, ignoreCap){
  const itemName = ITEMS.find(i => i.id === state.itemId)?.name || "Item";
  const steps = collectSteps(finalSol, []);

  els.resultHeader.textContent =
    optMode === "uses"
      ? "Optimal solution found (least prior work penalty)!"
      : "Optimal solution found (least cumulative levels)!";

  els.resultMeta.textContent =
    `Completed in ${ms.toFixed(1)} ms • Total cost: ${finalSol.cost} levels • Final anvil uses: ${finalSol.uses} (penalty ${priorPenalty(finalSol.uses)})`;

  els.resultSteps.innerHTML = "";

  const names = finalSol._names;
  const levels = finalSol._levels;

  for(const s of steps){
    const li = document.createElement("li");

    const t = maskList(s.target.mask, names, levels);
    const b = maskList(s.sacrifice.mask, names, levels);

    const too = (!ignoreCap && s.stepCost >= 40) ? `<span class="badTag">Too Expensive</span>` : "";

    if(s.type === "MERGE"){
      li.innerHTML = `
        Combine <strong>Book</strong> (${escapeHTML(t)}) with <strong>Book</strong> (${escapeHTML(b)}) ${too}
        <div class="stepSmall">
          Cost: ${s.stepCost} levels • Paid penalties: ${priorPenalty(s.target.uses)} + ${priorPenalty(s.sacrifice.uses)} • Result uses: ${s.result.uses}
        </div>
      `;
    } else {
      const itemLabel = t ? `${itemName} (${t})` : itemName;
      li.innerHTML = `
        Combine <strong>${escapeHTML(itemLabel)}</strong> with <strong>Book</strong> (${escapeHTML(b)}) ${too}
        <div class="stepSmall">
          Cost: ${s.stepCost} levels • Paid penalties: ${priorPenalty(s.target.uses)} + ${priorPenalty(s.sacrifice.uses)} • Result uses: ${s.result.uses}
        </div>
      `;
    }

    els.resultSteps.appendChild(li);
  }

  els.resultNote.textContent =
    "Note: This assumes you start with max-level books (e.g., villager trades) and 0 anvil uses on everything.";
}

function escapeHTML(s){
  return String(s)
    .replaceAll("&","&amp;")
    .replaceAll("<","&lt;")
    .replaceAll(">","&gt;");
}