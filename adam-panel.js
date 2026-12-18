/* Adam IT panel — Al Mahir Service owner dashboard only.
   Loaded only by admin.html; never on public/customer pages.
   Requests live in this site's own Supabase (it_tickets). Only task
   metadata syncs to Highness Owner Control — no customer data. */
(function () {
  "use strict";
  var TIERS = {
    simple: { en: "Simple task", ar: "عمل بسيط", aed: 1 },
    "5min": { en: "Up to 5 minutes", ar: "حتى 5 دقائق", aed: 2 },
    "10min": { en: "Up to 10 minutes", ar: "حتى 10 دقائق", aed: 5 },
    over10: { en: "Over 10 minutes", ar: "أكثر من 10 دقائق", aed: 10 }
  };
  var T = {
    en: { title: "Adam — External IT", intro: "Send a maintenance or development request to Adam. Nothing is charged for work you did not request.",
      prices: "Adam prices", newReq: "New request to Adam", subject: "Subject", details: "Details",
      tier: "Work size", send: "Send request", sending: "Sending…", sent: "Request sent to Adam.",
      mine: "My requests", none: "No requests yet.", loadErr: "Could not load requests. If this is the first time, run supabase-adam.sql once in Supabase SQL Editor.",
      status: "Status", amount: "Amount", payNow: "Pay now", proof: "Upload payment proof", markPaid: "Mark paid",
      paid: "Paid", unpaid: "Awaiting payment", awaiting: "Awaiting completion",
      acct: "Request account number", acctSent: "Account number requested — it will be sent to you, never shown publicly.",
      open: "Open", doing: "In progress", waiting: "Waiting for you", done: "Done",
      refresh: "Refresh", proofSaved: "Payment proof saved.", aed: "AED", proofImg: "Proof image from Adam" },
    ar: { title: "آدم — تقنية المعلومات الخارجي", intro: "أرسل طلب صيانة أو تطوير إلى آدم. لا يُحتسب أي مبلغ عن عمل لم تطلبه.",
      prices: "أسعار آدم", newReq: "طلب جديد إلى آدم", subject: "الموضوع", details: "التفاصيل",
      tier: "حجم العمل", send: "إرسال الطلب", sending: "جارٍ الإرسال…", sent: "أُرسل الطلب إلى آدم.",
      mine: "طلباتي", none: "لا طلبات بعد.", loadErr: "تعذّر تحميل الطلبات. إن كانت هذه أول مرة، شغّل supabase-adam.sql مرة واحدة في Supabase SQL Editor.",
      status: "الحالة", amount: "المبلغ", payNow: "ادفع الآن", proof: "رفع إثبات الدفع", markPaid: "تعليم كمدفوع",
      paid: "مدفوع", unpaid: "بانتظار الدفع", awaiting: "بانتظار الإنجاز",
      acct: "طلب رقم الحساب", acctSent: "طُلب رقم الحساب — سيُرسل إليك ولن يظهر علنًا أبدًا.",
      open: "مفتوح", doing: "قيد التنفيذ", waiting: "بانتظارك", done: "منجز",
      refresh: "تحديث", proofSaved: "حُفظ إثبات الدفع.", aed: "درهم", proofImg: "صورة الإثبات من آدم" }
  };
  function lang() {
    var l = (document.documentElement.lang || "en").toLowerCase();
    return l.indexOf("ar") === 0 ? "ar" : "en";
  }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
    return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function sb() { return window.__almahirSb || null; }

  function render() {
    var host = document.getElementById("adam-panel");
    if (!host) return;
    var L = T[lang()];
    host.dir = lang() === "ar" ? "rtl" : "ltr";
    var priceRows = Object.keys(TIERS).map(function (k) {
      return "<tr><td>" + esc(TIERS[k][lang()]) + "</td><td>" + TIERS[k].aed + " " + L.aed + "</td></tr>";
    }).join("");
    var tierOpts = Object.keys(TIERS).map(function (k) {
      return '<option value="' + k + '">' + esc(TIERS[k][lang()]) + " — " + TIERS[k].aed + " " + L.aed + "</option>";
    }).join("");
    host.innerHTML =
      "<h2>" + L.title + "</h2><p class='muted'>" + L.intro + "</p>" +
      "<h3>" + L.prices + "</h3><div class='scroll'><table><tbody>" + priceRows + "</tbody></table></div>" +
      "<h3 style='margin-top:18px'>" + L.newReq + "</h3>" +
      "<form id='adam-form'><label>" + L.subject + "<input id='adam-subject' required maxlength='160'></label>" +
      "<label>" + L.details + "<textarea id='adam-body' rows='4' required maxlength='4000'></textarea></label>" +
      "<label>" + L.tier + "<select id='adam-tier'>" + tierOpts + "</select></label>" +
      "<p><button class='btn' type='submit' id='adam-send'>" + L.send + "</button> " +
      "<span id='adam-status' aria-live='polite'></span></p></form>" +
      "<h3 style='margin-top:18px'>" + L.mine + " <button class='btn ghost small' type='button' id='adam-refresh'>" + L.refresh + "</button></h3>" +
      "<div id='adam-list'><p class='muted'>…</p></div>";
    document.getElementById("adam-form").addEventListener("submit", submit);
    document.getElementById("adam-refresh").addEventListener("click", load);
    load();
  }

  /* Adam proof images: reply may carry [proof:dashboard-control]
     (bundled proof, loaded on demand) or [proof-image:https://…png]. */
  function replyHtml(L, reply) {
    var marker = "[proof:dashboard-control]";
    var hasBundled = reply.indexOf(marker) >= 0;
    var text = reply.split(marker).join("").trim();
    var img = "";
    var m = text.match(/\[proof-image:(https:\/\/[^\]\s]+)\]/);
    if (m) { img = m[1]; text = text.replace(m[0], "").trim(); }
    var html = text ? "<p class='msg'><strong>Adam:</strong> " + esc(text) + "</p>" : "";
    if (img) html += "<p><img alt='" + esc(L.proofImg) + "' src='" + esc(img) +
      "' style='max-width:100%;height:auto;border-radius:8px'></p>";
    if (hasBundled) html += "<p><img alt='" + esc(L.proofImg) +
      "' data-adam-proof='dashboard' style='max-width:100%;height:auto;border-radius:8px'></p>";
    return html;
  }
  function loadProofImages(box) {
    var imgs = box.querySelectorAll("img[data-adam-proof='dashboard']");
    if (!imgs.length) return;
    var apply = function () {
      if (!window.__adamProofDashboard) return;
      Array.prototype.forEach.call(imgs, function (i) { i.src = window.__adamProofDashboard; });
    };
    if (window.__adamProofDashboard) { apply(); return; }
    var s = document.createElement("script");
    s.src = "adam-proof-dashboard.js"; s.onload = apply;
    document.head.appendChild(s);
  }
  function statusLabel(L, s) {
    return { open: L.open, doing: L.doing, waiting_owner: L.waiting, done: L.done }[s] || s || L.open;
  }
  function load() {
    var box = document.getElementById("adam-list"); if (!box) return;
    var L = T[lang()], client = sb();
    if (!client) { box.innerHTML = "<p class='err'>" + L.loadErr + "</p>"; return; }
    client.from("it_tickets")
      .select("id,title,body,status,price_tier,price_aed,payment_status,payment_proof_path,reply,created_at")
      .eq("assigned_role", "it_adam").order("created_at", { ascending: false })
      .then(function (r) {
        if (r.error) throw r.error;
        var rows = r.data || [];
        if (!rows.length) { box.innerHTML = "<p class='muted'>" + L.none + "</p>"; return; }
        box.innerHTML = rows.map(function (t) {
          var amount = Number(t.price_aed || (TIERS[t.price_tier] || {}).aed || 0);
          var pay = t.payment_status === "paid" ? L.paid
            : t.status === "done" ? L.unpaid : L.awaiting;
          var payBlock = (t.status === "done" && t.payment_status !== "paid")
            ? "<p><strong>" + L.payNow + ": " + amount + " " + L.aed + "</strong><br>" +
              "<label>" + L.proof + "<input type='file' accept='image/*,.pdf' data-proof='" + esc(t.id) + "'></label>" +
              "<button class='btn small' type='button' data-acct='" + esc(t.id) + "'>" + L.acct + "</button> " +
              "<button class='btn yellow small' type='button' data-paid='" + esc(t.id) + "'>" + L.markPaid + "</button> " +
              "<span data-pay-status='" + esc(t.id) + "' aria-live='polite'></span></p>"
            : "";
          return "<div class='card' style='margin-bottom:12px'><strong>" + esc(t.title) + "</strong>" +
            "<p class='msg'>" + esc(t.body) + "</p>" +
            (t.reply ? replyHtml(L, t.reply) : "") +
            "<p class='muted'>" + L.status + ": " + esc(statusLabel(L, t.status)) + " · " +
            L.amount + ": " + amount + " " + L.aed + " · " + esc(pay) + "</p>" + payBlock + "</div>";
        }).join("");
        wire(box); loadProofImages(box);
      })
      .catch(function () { box.innerHTML = "<p class='err'>" + L.loadErr + "</p>"; });
  }
  function wire(box) {
    var L = T[lang()], client = sb();
    Array.prototype.forEach.call(box.querySelectorAll("[data-paid]"), function (b) {
      b.addEventListener("click", function () {
        client.from("it_tickets").update({ payment_status: "paid" })
          .eq("id", b.getAttribute("data-paid")).then(load);
      });
    });
    Array.prototype.forEach.call(box.querySelectorAll("[data-acct]"), function (b) {
      b.addEventListener("click", function () {
        var id = b.getAttribute("data-acct");
        client.from("it_tickets").update({ account_requested: true }).eq("id", id).then(function () {
          var s = box.querySelector("[data-pay-status='" + id + "']");
          if (s) s.textContent = L.acctSent;
        });
      });
    });
    Array.prototype.forEach.call(box.querySelectorAll("[data-proof]"), function (input) {
      input.addEventListener("change", function () {
        var file = input.files && input.files[0]; if (!file) return;
        var id = input.getAttribute("data-proof");
        var path = id + "/" + Date.now() + "-" + file.name.replace(/[^\w.\-]+/g, "_");
        client.storage.from("adam-payment-proofs").upload(path, file).then(function (r) {
          if (r.error) throw r.error;
          return client.from("it_tickets").update({ payment_proof_path: path }).eq("id", id);
        }).then(function () {
          var s = box.querySelector("[data-pay-status='" + id + "']");
          if (s) s.textContent = L.proofSaved;
        }).catch(function (e) { alert(e.message || e); });
      });
    });
  }
  function submit(ev) {
    ev.preventDefault();
    var L = T[lang()], client = sb();
    var btn = document.getElementById("adam-send"), st = document.getElementById("adam-status");
    if (!client) { st.className = "err"; st.textContent = L.loadErr; return; }
    btn.disabled = true; st.className = "muted"; st.textContent = L.sending;
    var tier = document.getElementById("adam-tier").value;
    client.auth.getSession().then(function (r) {
      var user = r.data.session && r.data.session.user;
      return client.from("it_tickets").insert({
        title: document.getElementById("adam-subject").value.trim(),
        body: document.getElementById("adam-body").value.trim(),
        status: "open", assigned_role: "it_adam",
        price_tier: tier, price_aed: TIERS[tier].aed,
        payment_status: "awaiting_completion",
        created_by: user ? user.id : null, source_site: "almahirservice"
      });
    }).then(function (r) {
      if (r.error) throw r.error;
      st.className = "ok"; st.textContent = L.sent;
      ev.target.reset(); load();
    }).catch(function (e) {
      st.className = "err"; st.textContent = e.message || L.loadErr;
    }).finally(function () { btn.disabled = false; });
  }

  function mount() {
    var app = document.getElementById("app");
    if (!app || document.getElementById("adam-panel")) return;
    var sec = document.createElement("section");
    sec.className = "card"; sec.id = "adam-panel";
    app.appendChild(sec);
    render();
    new MutationObserver(function () { render(); })
      .observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", mount);
  else mount();
})();
