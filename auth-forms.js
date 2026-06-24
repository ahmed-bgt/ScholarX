// Wire signup and login forms to Firebase Auth
import { auth } from "./firebase-init.js";
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  updateProfile,
  GoogleAuthProvider,
  signInWithPopup
} from "https://www.gstatic.com/firebasejs/12.13.0/firebase-auth.js";

function showMessage(el, text, isError) {
  if (!el) return;
  el.textContent = text;
  el.className = "auth-message " + (isError ? "auth-message--error" : "auth-message--success");
  el.hidden = false;
}

function setSubmitLoading(form, loading) {
  var btn = form.querySelector('button[type="submit"]');
  if (btn) {
    btn.disabled = loading;
    btn.textContent = loading ? "Please wait…" : (form.id === "signup-form" ? "Create account" : "Log in");
  }
}

// Signup form
var signupForm = document.getElementById("signup-form");
if (signupForm) {
  var signupMsg = document.getElementById("signup-message");
  if (!signupMsg) {
    signupMsg = document.createElement("p");
    signupMsg.id = "signup-message";
    signupMsg.className = "auth-message";
    signupMsg.hidden = true;
    signupForm.insertBefore(signupMsg, signupForm.firstChild);
  }

  signupForm.addEventListener("submit", function (e) {
    e.preventDefault();
    signupMsg.hidden = true;

    var first = document.getElementById("signup-first").value.trim();
    var last = document.getElementById("signup-last").value.trim();
    var email = document.getElementById("signup-email").value.trim();
    var password = document.getElementById("signup-password").value;
    var terms = document.getElementById("signup-terms");
    var agreed = terms ? terms.checked : false;

    if (!agreed) {
      showMessage(signupMsg, "Please agree to the Terms & Conditions.", true);
      return;
    }

    setSubmitLoading(signupForm, true);

    createUserWithEmailAndPassword(auth, email, password)
      .then(function (userCredential) {
        var fullName = (first + " " + last).trim();
        if (fullName) {
          return updateProfile(userCredential.user, { displayName: fullName }).then(function () {
            return userCredential;
          });
        }
        return userCredential;
      })
      .then(function () {
        window.location.href = "members.html#profile";
      })
      .catch(function (err) {
        setSubmitLoading(signupForm, false);
        showMessage(signupMsg, err.message || "Sign up failed.", true);
      });
  });
}

// Login form
var loginForm = document.getElementById("login-form");
if (loginForm) {
  var loginMsg = document.getElementById("login-message");
  if (!loginMsg) {
    loginMsg = document.createElement("p");
    loginMsg.id = "login-message";
    loginMsg.className = "auth-message";
    loginMsg.hidden = true;
    loginForm.insertBefore(loginMsg, loginForm.firstChild);
  }

  loginForm.addEventListener("submit", function (e) {
    e.preventDefault();
    loginMsg.hidden = true;

    var email = document.getElementById("login-email").value.trim();
    var password = document.getElementById("login-password").value;

    setSubmitLoading(loginForm, true);

    signInWithEmailAndPassword(auth, email, password)
      .then(function () {
        window.location.href = "members.html";
      })
      .catch(function (err) {
        setSubmitLoading(loginForm, false);
        showMessage(loginMsg, err.message || "Log in failed.", true);
      });
  });
}

// Google sign-in (used on both signup and login pages)
var googleButtons = document.querySelectorAll('.signup-social-btn[aria-label*="Google"]');
if (googleButtons.length) {
  var googleMsg = document.getElementById("signup-message") || document.getElementById("login-message");

  if (!googleMsg) {
    var hostForm = signupForm || loginForm;
    if (hostForm) {
      googleMsg = document.createElement("p");
      googleMsg.id = hostForm.id === "signup-form" ? "signup-message" : "login-message";
      googleMsg.className = "auth-message";
      googleMsg.hidden = true;
      hostForm.insertBefore(googleMsg, hostForm.firstChild);
    }
  }

  var provider = new GoogleAuthProvider();

  googleButtons.forEach(function (btn) {
    btn.addEventListener("click", function () {
      if (!auth) return;
      if (googleMsg) googleMsg.hidden = true;

      googleButtons.forEach(function (b) {
        b.disabled = true;
      });

      signInWithPopup(auth, provider)
        .then(function () {
          window.location.href = "members.html";
        })
        .catch(function (err) {
          googleButtons.forEach(function (b) {
            b.disabled = false;
          });
          if (googleMsg) {
            showMessage(googleMsg, err.message || "Google sign-in failed.", true);
          }
        });
    });
  });
}
