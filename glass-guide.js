/**
 * glass-guide.js — دليل زجاج السيارات
 * ملف مستقل تمامًا عن باقي الموقع، ولا يحتاج أي اتصال بالإنترنت.
 *
 * لإضافة رمز جديد (مثلاً حرف جديد يدل على ميزة جديدة في الزجاج):
 * زوّد سطر جديد في SYMBOL_LEGEND تحت بنفس الشكل بالظبط.
 *
 * لإضافة نوع زجاج/موضع جديد (مثل زجاج سقف، أو زجاج مثلث):
 * زوّد سطر جديد في POSITION_LEGEND تحت.
 */

(function () {
  "use strict";

  /* ----------------------------------------------------------------------
     1) قاموس رموز تفاصيل الزجاج (تُقرأ من داخل الكود، مثل VCS2ZX)
     رتّب الأطول أولًا تلقائيًا — لا داعي للترتيب اليدوي.
     ---------------------------------------------------------------------- */
  const SYMBOL_LEGEND = [
    { code: "q", en: "Humidity sensor", ar: "حساس رطوبة" },
    { code: "S",  en: "Sensor",          ar: "حساس" },
    { code: "Z",  en: "Camera",          ar: "كاميرا" },
    { code: "E",  en: "Egyptian",        ar: "مصري" },
    { code: "X",  en: "Imported",        ar: "مستورد" },
    { code: "VC",  en: "Chassis Number", ar: "فتحة رقم الشاسيه" },
    { code: "R",  en: "Rubber", ar: "كاوتش " },
    { code: "P",  en: "Mirror Mounting Base", ar: "قاعدة مرايا" },

    // 👇 زوّد رموز جديدة هنا بنفس الشكل:
    // { code: "XX", en: "English name", ar: "المعنى بالعربي" },
  ];

  /* ----------------------------------------------------------------------
     2) قاموس مواضع/أنواع الزجاج (جدول مرجعي فقط، مش جزء من فك الكود)
     ---------------------------------------------------------------------- */
  const POSITION_LEGEND = [
    { code: "F",     en: "Front windshield", ar: "زجاج أمامي" },
    { code: "R",     en: "Back windshield",  ar: "زجاج خلفي" },
    { code: "FDRH",  en: "Front Door Right Hand", ar: "زجاج باب أمامي يمين" },
    { code: "FDLH",  en: "Front Door Left Hand",  ar: "زجاج باب أمامي يسار" },
    { code: "RDRH",  en: "Rear Door Right Hand",  ar: "زجاج باب خلفي يمين" },
    { code: "RDLH",  en: "Rear Door Left Hand",   ar: "زجاج باب خلفي يسار" },
    { code: "FQR",  en: "Front Right Air Vent",   ar: "هوايةأمامى يمين" },
    { code: "FQL",  en: "Front Left Air Vent",   ar: "هوايةأمامى يسار" },
    { code: "RQR",  en: "Rear Right Air Vent",   ar: "هواية خلفى يمين" },
    { code: "RQL",  en: "Rear Left Air Vent",   ar: "هواية خلفى يسار" },
    { code: "RSR",  en: "Rear Right Quarter Glass",   ar: "جانب يمين" },
    { code: "RSL",  en: "Rear Left Quarter Glass",   ar: "جانب يسار" },
    { code: "panorama",  en: "roof",   ar: "سقف" },
    




    // 👇 زوّد مواضع جديدة هنا بنفس الشكل:
    // { code: "XXXX", en: "English name", ar: "المعنى بالعربي" },
  ];

  /* ----------------------------------------------------------------------
     3) بناء الجداول المرجعية في الصفحة
     ---------------------------------------------------------------------- */
  function buildLegendTable(tbodyId, rows) {
    const tbody = document.getElementById(tbodyId);
    if (!tbody) return;
    tbody.innerHTML = rows.map((r) => `
      <tr>
        <td class="code-cell">${r.code}</td>
        <td>${r.ar}</td>
        <td class="en-cell">${r.en}</td>
      </tr>
    `).join("");
  }

  /* ----------------------------------------------------------------------
     4) محلل الكود (Decoder)
     يفهم: حروف الرموز (VC, S, Z, E, X) + رقم قبل أي رمز يدل على عدده
     مثال: VCS2ZX = حساس رطوبة + حساس + 2×كاميرا + مستورد
     ---------------------------------------------------------------------- */

  // الأطول أولًا حتى يتم التقاط "VC" قبل محاولة قراءتها كحرفين منفصلين
  const sortedSymbols = [...SYMBOL_LEGEND].sort((a, b) => b.code.length - a.code.length);

  function decodeGlassCode(raw) {
    const input = String(raw || "").toUpperCase().replace(/\s+/g, "");
    const results = [];
    let i = 0;
    let pendingQty = null;

    while (i < input.length) {
      const ch = input[i];

      if (/[0-9]/.test(ch)) {
        // اجمع كل الأرقام المتتالية كرقم واحد (كمية)
        let numStr = "";
        while (i < input.length && /[0-9]/.test(input[i])) {
          numStr += input[i];
          i++;
        }
        pendingQty = parseInt(numStr, 10);
        continue;
      }

      // حاول تطابق أطول رمز معروف يبدأ من هنا
      const match = sortedSymbols.find((s) => input.startsWith(s.code, i));
      if (match) {
        results.push({
          symbol: match.code,
          qty: pendingQty || 1,
          en: match.en,
          ar: match.ar,
          unknown: false,
        });
        i += match.code.length;
        pendingQty = null;
      } else {
        // حرف غير معروف — سجّله كذلك حتى يعرف المستخدم إنه محتاج يضيفه
        results.push({ symbol: ch, qty: pendingQty || 1, en: null, ar: null, unknown: true });
        i += 1;
        pendingQty = null;
      }
    }

    return results;
  }

  function renderDecoded(results) {
    const container = document.getElementById("decoder-results");
    if (!container) return;

    if (!results.length) {
      container.innerHTML = '<div class="decoder-empty">اكتب كود الزجاج فوق لترى تفاصيله هنا…</div>';
      return;
    }

    container.innerHTML = results.map((r) => {
      if (r.unknown) {
        return `
          <div class="decoder-chip unknown">
            <span class="chip-symbol">${r.symbol}</span>
            <span class="chip-meaning">
              رمز غير معروف — أضِفه في SYMBOL_LEGEND داخل glass-guide.js
            </span>
          </div>
        `;
      }
      const qtyLabel = r.qty > 1 ? `<span class="chip-qty">× ${r.qty}</span>` : "";
      return `
        <div class="decoder-chip">
          <span class="chip-symbol">${r.symbol}</span>
          <span class="chip-meaning">
            ${r.ar}
            <span class="en">${r.en}</span>
          </span>
          ${qtyLabel}
        </div>
      `;
    }).join("");
  }

  /* ----------------------------------------------------------------------
     5) التشغيل
     ---------------------------------------------------------------------- */
  function init() {
    buildLegendTable("symbol-legend-body", SYMBOL_LEGEND);
    buildLegendTable("position-legend-body", POSITION_LEGEND);

    const input = document.getElementById("code-input");
    if (input) {
      input.addEventListener("input", () => {
        renderDecoded(decodeGlassCode(input.value));
      });
      renderDecoded([]); // حالة فارغة أولية
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
