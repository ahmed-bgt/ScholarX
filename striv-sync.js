/**
 * Scholar X sync: Firebase Auth + Firestore for profile, tasks, and XP.
 * When user is signed in, loads/saves data to Firestore and keeps localStorage in sync.
 */
import { auth, db } from "./firebase-init.js";
import { onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/12.9.0/firebase-auth.js";
import {
  doc,
  getDoc,
  setDoc,
  serverTimestamp
} from "https://www.gstatic.com/firebasejs/12.9.0/firebase-firestore.js";

var TASKS_KEY = "striv-home-tasks";
var WEEK_KEY = "striv-home-week";
var XP_KEY = "striv-home-xp";
var SELECTED_KEY = "striv-home-selected";
var PROFILE_KEY = "striv-profile";

function userDoc(uid) {
  return doc(db, "users", uid);
}

function sharedProgramsDoc() {
  return doc(db, "shared", "programs");
}

function readLocalAppData() {
  return {
    tasks: localStorage.getItem(TASKS_KEY) || "{}",
    weekOffset: parseInt(localStorage.getItem(WEEK_KEY) || "0", 10),
    xp: parseInt(localStorage.getItem(XP_KEY) || "0", 10),
    selectedDate: localStorage.getItem(SELECTED_KEY) || ""
  };
}

function writeLocalAppData(data) {
  if (data.tasks !== undefined) localStorage.setItem(TASKS_KEY, typeof data.tasks === "string" ? data.tasks : JSON.stringify(data.tasks));
  if (data.weekOffset !== undefined) localStorage.setItem(WEEK_KEY, String(data.weekOffset));
  if (data.xp !== undefined) localStorage.setItem(XP_KEY, String(data.xp));
  if (data.selectedDate !== undefined) localStorage.setItem(SELECTED_KEY, data.selectedDate || "");
}

function readLocalProfile() {
  try {
    var raw = localStorage.getItem(PROFILE_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch (_) {
    return {};
  }
}

function writeLocalProfile(profile) {
  if (profile && typeof profile === "object") {
    localStorage.setItem(PROFILE_KEY, JSON.stringify(profile));
  }
}

onAuthStateChanged(auth, function (user) {
  if (!user) {
    window.dispatchEvent(new CustomEvent("striv-auth-change", { detail: { user: null } }));
    return;
  }
  var uid = user.uid;
  getDoc(userDoc(uid))
    .then(function (snap) {
      var data = snap.exists() ? snap.data() : null;
      if (data) {
        if (data.tasks !== undefined) writeLocalAppData({ tasks: typeof data.tasks === "object" ? JSON.stringify(data.tasks) : data.tasks });
        if (data.xp !== undefined) writeLocalAppData({ xp: data.xp });
        if (data.selectedDate !== undefined) writeLocalAppData({ selectedDate: data.selectedDate });
        if (data.weekOffset !== undefined) writeLocalAppData({ weekOffset: data.weekOffset });
        if (data.profile && typeof data.profile === "object") {
          var pr = Object.assign({}, data.profile);
          if (user.email) pr.email = user.email;
          writeLocalProfile(pr);
        }
      } else {
        var local = readLocalAppData();
        var profileRaw = readLocalProfile();
        var switched = profileRaw.email && user.email && String(profileRaw.email).trim() !== String(user.email).trim();
        var profile = Object.assign({}, profileRaw, {
          email: user.email || "",
          displayName: switched
            ? (user.displayName && String(user.displayName).trim()) || ""
            : (profileRaw.displayName && String(profileRaw.displayName).trim()) || (user.displayName || ""),
          photoURL: switched
            ? (user.photoURL && String(user.photoURL).trim()) || ""
            : (profileRaw.photoURL && String(profileRaw.photoURL).trim()) || (user.photoURL || "")
        });
        var tasksStr = typeof local.tasks === "string" ? local.tasks : JSON.stringify(local.tasks || {});
        var selected = local.selectedDate || new Date().toISOString().slice(0, 10);
        writeLocalAppData({ tasks: tasksStr, xp: local.xp, selectedDate: selected, weekOffset: local.weekOffset });
        writeLocalProfile(profile);
        var payload = {
          tasks: tasksStr,
          xp: local.xp,
          selectedDate: selected,
          weekOffset: local.weekOffset,
          profile: profile,
          updatedAt: serverTimestamp()
        };
        return setDoc(userDoc(uid), payload).then(function () {});
      }
    })
    .then(function () {
      window.dispatchEvent(new CustomEvent("striv-sync-loaded", { detail: { uid: uid } }));
      window.dispatchEvent(new CustomEvent("striv-auth-change", { detail: { user: user } }));
    })
    .catch(function (err) {
      console.error("Scholar X sync load error", err);
      window.dispatchEvent(new CustomEvent("striv-auth-change", { detail: { user: user } }));
    });
});

function getUserId() {
  var u = auth.currentUser;
  return u ? u.uid : null;
}

function saveAppData(payload) {
  var uid = getUserId();
  if (!uid) return Promise.resolve();
  var ref = userDoc(uid);
  return getDoc(ref).then(function (snap) {
    var data = snap.exists() ? snap.data() : {};
    var next = {
      ...data,
      tasks: payload.tasks !== undefined ? (typeof payload.tasks === "string" ? payload.tasks : JSON.stringify(payload.tasks)) : (data.tasks !== undefined ? data.tasks : "{}"),
      xp: payload.xp !== undefined ? payload.xp : data.xp,
      selectedDate: payload.selectedDate !== undefined ? payload.selectedDate : data.selectedDate,
      weekOffset: payload.weekOffset !== undefined ? payload.weekOffset : data.weekOffset,
      updatedAt: serverTimestamp()
    };
    return setDoc(ref, next);
  });
}

function saveProfile(profile) {
  var uid = getUserId();
  if (!uid) return Promise.resolve();
  var ref = userDoc(uid);
  return getDoc(ref).then(function (snap) {
    var data = snap.exists() ? snap.data() : {};
    var prev = data.profile && typeof data.profile === "object" ? data.profile : {};
    var inc = profile && typeof profile === "object" ? profile : {};
    var next = {
      ...data,
      profile: Object.assign({}, prev, inc),
      updatedAt: serverTimestamp()
    };
    return setDoc(ref, next);
  });
}

function logout() {
  return signOut(auth);
}

function loadSharedPrograms() {
  var ref = sharedProgramsDoc();
  return getDoc(ref).then(function (snap) {
    if (!snap.exists()) return [];
    var data = snap.data() || {};
    var programs = Array.isArray(data.programs) ? data.programs : [];
    return programs;
  }).catch(function () {
    return [];
  });
}

function saveSharedPrograms(programs) {
  var uid = getUserId();
  if (!uid) return Promise.reject(new Error("Not signed in"));
  var ref = sharedProgramsDoc();
  return setDoc(ref, {
    programs: Array.isArray(programs) ? programs : [],
    updatedAt: serverTimestamp()
  }, { merge: true });
}

window.strivSync = {
  getUserId: getUserId,
  getCurrentUser: function () {
    return auth.currentUser;
  },
  saveAppData: saveAppData,
  saveProfile: saveProfile,
  logout: logout,
  loadSharedPrograms: loadSharedPrograms,
  saveSharedPrograms: saveSharedPrograms,
  readLocalProfile: readLocalProfile,
  writeLocalProfile: writeLocalProfile,
  readLocalAppData: readLocalAppData,
  writeLocalAppData: writeLocalAppData
};
