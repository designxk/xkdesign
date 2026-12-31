/* ==========================================================================
   XinKon Vending — Shared Site Scripts
   - Mobile navigation toggle
   - Web3Forms inquiry submission (AJAX, no page reload)
   - GA4 event helpers (gtag loaded globally in <head>)
   - Spec-page image gallery switching
   - Footer current year
   ========================================================================== */

(function () {
  "use strict";

  /* -------------------------- Mobile nav -------------------------------- */
  document.addEventListener("DOMContentLoaded", function () {
    var toggle = document.querySelector(".nav-toggle");
    var nav = document.querySelector(".main-nav");

    if (toggle && nav) {
      toggle.addEventListener("click", function () {
        nav.classList.toggle("open");
        toggle.setAttribute("aria-expanded", nav.classList.contains("open") ? "true" : "false");
      });

      // Close the menu after clicking a link on mobile
      nav.querySelectorAll("a").forEach(function (link) {
        link.addEventListener("click", function () {
          if (window.innerWidth <= 820) {
            nav.classList.remove("open");
            toggle.setAttribute("aria-expanded", "false");
          }
        });
      });
    }

    /* ------------------------ Footer year -------------------------------- */
    var yearEl = document.getElementById("current-year");
    if (yearEl) {
      yearEl.textContent = String(new Date().getFullYear());
    }

    /* ------------------------ Spec gallery ------------------------------- */
    var mainImage = document.getElementById("spec-main-image");
    var thumbs = document.querySelectorAll(".spec-thumb");

    if (mainImage && thumbs.length) {
      thumbs.forEach(function (thumb) {
        thumb.addEventListener("click", function () {
          var src = thumb.getAttribute("data-src");
          if (src) mainImage.setAttribute("src", src);
          thumbs.forEach(function (t) { t.classList.remove("active"); });
          thumb.classList.add("active");
        });
      });
    }

    /* ------------------------ Web3Forms ---------------------------------- */
    var form = document.getElementById("inquiry-form");

    if (form) {
      form.addEventListener("submit", function (e) {
        e.preventDefault();

        var submitBtn = form.querySelector('button[type="submit"]');
        var msgEl = document.getElementById("form-message");

        function showMessage(type, text) {
          if (!msgEl) return;
          msgEl.className = "form-msg show " + type;
          msgEl.textContent = text;
          msgEl.scrollIntoView({ behavior: "smooth", block: "nearest" });
        }

        // Basic client-side validation
        var name = form.querySelector('[name="name"]');
        var email = form.querySelector('[name="email"]');
        var message = form.querySelector('[name="message"]');

        if (!name.value.trim() || !email.value.trim() || !message.value.trim()) {
          showMessage("error", "Please complete all required fields (Name, Email, Message).");
          return;
        }

        var emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailPattern.test(email.value.trim())) {
          showMessage("error", "Please enter a valid email address.");
          return;
        }

        if (submitBtn) {
          submitBtn.disabled = true;
          submitBtn.textContent = "Sending...";
        }
        if (msgEl) msgEl.className = "form-msg";

        var formData = new FormData(form);

        fetch("https://api.web3forms.com/submit", {
          method: "POST",
          headers: { "Accept": "application/json" },
          body: formData
        })
          .then(function (response) {
            return response.json().catch(function () {
              throw new Error("Invalid response from server.");
            });
          })
          .then(function (data) {
            if (data && data.success) {
              showMessage("success", "Thank you! Your inquiry has been sent. We will review it and get back to you.");
              form.reset();
              trackEvent("inquiry_submit_success", { form_location: getFormLocation() });
            } else {
              var err = (data && data.message) || "Submission failed. Please try again or contact us by email.";
              showMessage("error", err);
              trackEvent("inquiry_submit_error", { form_location: getFormLocation() });
            }
          })
          .catch(function () {
            showMessage("error", "Network error. Please check your connection or email us directly.");
            trackEvent("inquiry_submit_error", { form_location: "network_error" });
          })
          .finally(function () {
            if (submitBtn) {
              submitBtn.disabled = false;
              submitBtn.textContent = "Send Inquiry";
            }
          });
      });
    }

    /* ------------------------ GA4 helpers -------------------------------- */
    function trackEvent(name, params) {
      if (typeof window.gtag === "function") {
        window.gtag("event", name, params || {});
      }
    }

    function getFormLocation() {
      var path = window.location.pathname.split("/").pop() || "index.html";
      return path;
    }

    // Track WhatsApp / email link clicks as leads
    document.querySelectorAll('a[data-track="whatsapp"], a[data-track="email"]').forEach(function (link) {
      link.addEventListener("click", function () {
        trackEvent("contact_click", {
          method: link.getAttribute("data-track"),
          page: getFormLocation()
        });
      });
    });

    // Track "View Specs" / detail button clicks
    document.querySelectorAll("a[data-track='view_specs']").forEach(function (link) {
      link.addEventListener("click", function () {
        trackEvent("view_specs", { product: link.getAttribute("data-product") || "unknown" });
      });
    });

    // Track sample CTA clicks and other tagged links
    document.querySelectorAll("a[data-track='sample_cta_click']").forEach(function (link) {
      link.addEventListener("click", function () {
        trackEvent("sample_cta_click", { page: getFormLocation() });
      });
    });

    // Show sample policy hint when 1-unit sample is selected
    var qty = document.getElementById("quantity");
    var hint = document.getElementById("sample-hint");
    if (qty && hint) {
      var toggleHint = function () {
        var v = qty.value.toLowerCase();
        hint.hidden = !(v.indexOf("1 unit") !== -1 || v.indexOf("sample") !== -1);
      };
      qty.addEventListener("change", toggleHint);
      toggleHint();
    }

    // Expose helper globally for inline usage if needed
    window.xinkonTrackEvent = trackEvent;
  });
})();
