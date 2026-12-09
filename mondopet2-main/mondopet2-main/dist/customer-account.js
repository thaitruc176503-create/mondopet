import { normalizeCustomerName, normalizePhone } from './shared/customer-inputs.mjs';

const dialog = document.getElementById('customerAccount');
const openButton = document.getElementById('openCustomerAccount');
const notice = document.getElementById('accountNotice');
const title = document.getElementById('accountTitle');
const views = Object.fromEntries([...dialog.querySelectorAll('[data-account-view]')].map(element => [element.dataset.accountView, element]));
const titles = { signup: 'Tạo tài khoản', login: 'Đăng nhập', forgot: 'Khôi phục mật khẩu', recovery: 'Lưu mã khôi phục', profile: 'Tài khoản của bạn' };
const genericError = 'Chưa thực hiện được yêu cầu. Bạn thử lại sau nhé.';
let view = 'signup';
let busy = false;
let currentRecoveryCode = '';

function showNotice(message = '', error = false) {
  notice.textContent = message;
  notice.toggleAttribute('data-error', error);
}
function showView(next) {
  view = next;
  for (const [key, element] of Object.entries(views)) element.hidden = key !== next;
  title.textContent = titles[next] || 'Tài khoản';
  showNotice();
  if (dialog.open) views[next].querySelector('input')?.focus();
}
function showProfile(profile) {
  document.getElementById('accountName').textContent = profile.name;
  document.getElementById('accountPhone').textContent = profile.phone.replace(/^\+84/, '0');
  showView('profile');
}
function showRecovery(code) {
  currentRecoveryCode = code;
  document.getElementById('newRecoveryCode').textContent = code;
  showView('recovery');
}
function showDialog() { if (!dialog.open) dialog.showModal(); views[view].querySelector('input')?.focus(); }
class RequestError extends Error { constructor(message, status) { super(message); this.status = status; } }
async function accountRequest(part, body) {
  const response = await fetch(`/api/customer/${part}`, body === undefined ? { credentials: 'same-origin' } : {
    method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
  });
  const data = await response.json();
  if (!response.ok) throw new RequestError(data.error ?? genericError, response.status);
  return data;
}
const submit = {
  async signup(form) {
    const phone = normalizePhone(form.get('phone'));
    const name = normalizeCustomerName(form.get('name'));
    const password = form.get('password');
    if (!phone || !name) throw new RequestError('Vui lòng nhập họ tên và số điện thoại Việt Nam hợp lệ.', 400);
    const result = await accountRequest('signup', { name, phone, password });
    views.signup.reset();
    showRecovery(result.recoveryCode);
    showNotice('Tài khoản đã được tạo. Hãy lưu mã khôi phục trước khi tiếp tục.');
  },
  async login(form) {
    const phone = normalizePhone(form.get('phone'));
    if (!phone) throw new RequestError('Vui lòng nhập số điện thoại Việt Nam hợp lệ.', 400);
    const result = await accountRequest('login', { phone, password: form.get('password') });
    views.login.reset();
    showProfile(result.profile);
  },
  async forgot(form) {
    const phone = normalizePhone(form.get('phone'));
    if (!phone) throw new RequestError('Vui lòng nhập số điện thoại Việt Nam hợp lệ.', 400);
    const result = await accountRequest('recover', { phone, recoveryCode: form.get('recoveryCode'), password: form.get('password') });
    views.forgot.reset();
    showRecovery(result.recoveryCode);
    showNotice('Đã khôi phục mật khẩu. Mã khôi phục cũ đã được thay bằng mã mới.');
  },
};
function setBusy(active) {
  busy = active;
  dialog.setAttribute('aria-busy', String(active));
  for (const button of dialog.querySelectorAll('[type="submit"], [data-account-logout], [data-account-target], #copyRecoveryCode')) button.disabled = active;
}
function displayError(error) {
  if (error instanceof RequestError) return showNotice(error.message, true);
  if (error.status === 429) return showNotice('Bạn đã gửi yêu cầu nhiều lần. Vui lòng thử lại sau ít phút.', true);
  showNotice(genericError, true);
}
async function run(action) {
  if (busy) return;
  showNotice(); setBusy(true);
  try { await action(); } catch (error) { displayError(error); } finally { setBusy(false); }
}
openButton.addEventListener('click', showDialog);
dialog.addEventListener('close', () => { for (const input of dialog.querySelectorAll('input[type="password"]')) input.value = ''; });
dialog.addEventListener('click', event => {
  const target = event.target.closest('[data-account-target], [data-account-logout], #copyRecoveryCode');
  if (!target || busy) return;
  if (target.id === 'copyRecoveryCode') return void (async () => { try { if (!navigator.clipboard?.writeText) throw new Error('Clipboard unavailable'); await navigator.clipboard.writeText(currentRecoveryCode); showNotice('Đã sao chép mã khôi phục.'); } catch { showNotice('Không sao chép được. Hãy ghi lại mã hiển thị.'); } })();
  if (target.dataset.accountTarget) return showView(target.dataset.accountTarget);
  void run(async () => {
    await accountRequest('logout', {});
    for (const form of dialog.querySelectorAll('.account-form')) form.reset();
    showView('login'); showNotice('Bạn đã đăng xuất.');
  });
});
dialog.addEventListener('submit', event => {
  const action = submit[event.target.dataset.accountView];
  if (!action) return;
  event.preventDefault();
  if (!busy) void run(() => action(new FormData(event.target)));
});
await run(async () => {
  try {
    const result = await accountRequest('profile');
    if (result.profile) showProfile(result.profile);
  } catch { /* Account state is optional until the customer opens the dialog. */ }
});
