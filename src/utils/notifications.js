// notifications.js - Achievement Unlock Toast Notifications (Sequential Single Toast Queue)
import confetti from 'canvas-confetti';
import { getLanguage } from './i18n.js';
import { escapeHtml } from './security.js';

let toastContainer = null;
const notificationQueue = [];
let isShowingToast = false;
let isNotificationsSuppressed = false;

export const MUTE_NOTIFICATIONS_KEY = 'gv_mute_notifications';

export function isNotificationsMuted() {
  try {
    return typeof localStorage !== 'undefined' && localStorage.getItem(MUTE_NOTIFICATIONS_KEY) === '1';
  } catch {
    return false;
  }
}

export function setNotificationsMuted(muted) {
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(MUTE_NOTIFICATIONS_KEY, muted ? '1' : '0');
    }
  } catch {}
  if (muted) {
    notificationQueue.length = 0;
  }
}

export function suppressAchievementNotifications(suppress = true) {
  isNotificationsSuppressed = !!suppress;
  if (suppress) {
    notificationQueue.length = 0;
  }
}

function ensureToastContainer() {
  if (!toastContainer || !document.body.contains(toastContainer)) {
    toastContainer = document.createElement('div');
    toastContainer.id = 'achievement-toast-container';
    toastContainer.className = 'achievement-toast-container';
    document.body.appendChild(toastContainer);
  }
  return toastContainer;
}

export function notifyAchievementUnlocked(achievement) {
  if (isNotificationsSuppressed || isNotificationsMuted()) return;
  if (!achievement || !achievement.id) return;
  // Prevent flood: if queue already has 2 items waiting, drop excess
  if (notificationQueue.length >= 2) return;
  // Prevent duplicate notifications in queue
  if (!notificationQueue.some(item => item.id === achievement.id)) {
    notificationQueue.push(achievement);
  }
  processNextInQueue();
}

function processNextInQueue() {
  if (isShowingToast || notificationQueue.length === 0) return;
  isShowingToast = true;

  const achievement = notificationQueue.shift();
  showToast(achievement, () => {
    isShowingToast = false;
    // 350ms pause between achievements so each achievement gets its own dedicated spotlight
    if (notificationQueue.length > 0) {
      setTimeout(processNextInQueue, 350);
    }
  });
}

function showToast(achievement, onComplete) {
  const container = ensureToastContainer();
  // Clear any leftover toast element
  container.innerHTML = '';

  const isTr = getLanguage() === 'tr';
  const badgeText = isTr ? '🎉 YENİ BAŞARIM AÇILDI!' : '🎉 NEW ACHIEVEMENT UNLOCKED!';
  const titleText = escapeHtml(isTr ? (achievement.title || achievement.titleEn || 'Yeni Başarım') : (achievement.titleEn || achievement.title || 'New Achievement'));
  const descText = escapeHtml(isTr ? (achievement.desc || achievement.descEn || '') : (achievement.descEn || achievement.desc || ''));

  const toast = document.createElement('div');
  toast.className = 'achievement-toast';
  toast.innerHTML = `
    <div class="ach-toast-glow"></div>
    <div class="ach-toast-icon-wrap">
      <span class="ach-toast-icon">${escapeHtml(achievement.icon || '🏆')}</span>
    </div>
    <div class="ach-toast-content">
      <div class="ach-toast-header">
        <span class="ach-toast-badge">${badgeText}</span>
      </div>
      <div class="ach-toast-title">${titleText}</div>
      <div class="ach-toast-desc">${descText}</div>
    </div>
  `;

  container.appendChild(toast);

  // Confetti burst for this achievement
  try {
    confetti({
      particleCount: 45,
      spread: 60,
      origin: { y: 0.12, x: 0.5 }
    });
  } catch {}

  let dismissed = false;
  let timerId = null;

  function dismiss() {
    if (dismissed) return;
    dismissed = true;
    if (timerId) clearTimeout(timerId);
    toast.classList.add('dismissing');
    setTimeout(() => {
      if (toast.parentNode) toast.parentNode.removeChild(toast);
      onComplete();
    }, 350);
  }

  toast.addEventListener('click', dismiss);
  // Auto dismiss after 3.8 seconds so user can read each achievement comfortably
  timerId = setTimeout(dismiss, 3800);
}
