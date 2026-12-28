/* =========================================================
   ZAIKA - Registration form validation
   Lab Assignment 02 - Web Technologies (CSC336)

   Requirements covered:
   1. Required fields          -> every rule checks for an empty value first
   2. Input validation         -> name, email, phone, address, password rules
   3. Password confirmation    -> confirmPassword must equal password
   4. Error handling + submit  -> errors shown under each field, submit is
                                  blocked when invalid, success message when valid
   ========================================================= */
'use strict';

const form = document.getElementById('registerForm');
const successBox = document.getElementById('successBox');

/* ---------- Regular expressions ---------- */
const NAME_PATTERN  = /^[A-Za-z][A-Za-z .'-]*$/;                // letters, spaces, . ' -
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;           // something@domain.com
const PHONE_PATTERN = /^(03\d{9}|\+923\d{9})$/;                  // 03001234567 or +923001234567

/* ---------- Validation rules ----------
   Each rule receives the field's value and returns an error message.
   An empty string "" means the value is valid. */
const rules = {
  fullName(value) {
    if (value === '') return 'Full name is required.';
    if (value.length < 3) return 'Name must be at least 3 characters long.';
    if (!NAME_PATTERN.test(value)) return 'Name can only contain letters and spaces.';
    return '';
  },

  phone(value) {
    if (value === '') return 'Phone number is required.';
    const digits = value.replace(/[\s-]/g, '');                   // ignore spaces and dashes
    if (!PHONE_PATTERN.test(digits)) return 'Enter a valid Pakistani number like 0300-1234567.';
    return '';
  },

  email(value) {
    if (value === '') return 'Email address is required.';
    if (!EMAIL_PATTERN.test(value)) return 'Enter a valid email like name@example.com.';
    return '';
  },

  branch(value) {
    return value === '' ? 'Please choose your nearest branch.' : '';
  },

  address(value) {
    if (value === '') return 'Delivery address is required.';
    if (value.length < 10) return 'Please enter a fuller address (at least 10 characters).';
    return '';
  },

  password(value) {
    if (value === '') return 'Password is required.';
    if (value.length < 8) return 'Password must be at least 8 characters long.';
    if (!/[A-Za-z]/.test(value) || !/\d/.test(value)) return 'Password must contain at least one letter and one number.';
    return '';
  },

  // Cross-field rule: needs the password value as well
  confirmPassword(value) {
    if (value === '') return 'Please confirm your password.';
    if (value !== form.elements.password.value) return 'Passwords do not match.';
    return '';
  },

  terms(_value, field) {
    return field.checked ? '' : 'You must accept the terms to continue.';
  }
};

/* ---------- Helpers ---------- */
function getValue(field) {
  return field.type === 'checkbox' ? String(field.checked) : field.value.trim();
}

// Validates one field, updates its error message + colours, returns true if valid
function validateField(field) {
  const rule = rules[field.name];
  if (!rule) return true;

  const message = rule(getValue(field), field);
  const errorEl = document.getElementById(field.name + '-error');

  errorEl.textContent = message;
  field.classList.toggle('is-invalid', message !== '');
  field.classList.toggle('is-valid', message === '');
  field.setAttribute('aria-invalid', message !== '' ? 'true' : 'false');
  return message === '';
}

// Password strength meter (weak / medium / strong)
function updateStrength(value) {
  const bars = document.querySelectorAll('#strength span');
  const text = document.getElementById('strengthText');

  let score = 0;
  if (value.length >= 8) score++;
  if (/[A-Za-z]/.test(value) && /\d/.test(value)) score++;
  if (value.length >= 12 || /[^A-Za-z0-9]/.test(value)) score++;
  if (value === '') score = 0;

  const labels = ['', 'Weak', 'Medium', 'Strong'];
  bars.forEach((bar, index) => {
    bar.className = index < score ? 'on s' + score : '';
  });
  text.textContent = labels[score];
  text.className = 'strength-text s' + score;
}

/* ---------- Live validation ----------
   A field is checked when the user leaves it (blur). After it has been
   marked invalid, it is re-checked on every keystroke so the message
   disappears as soon as the problem is fixed. */
Array.from(form.elements).forEach((field) => {
  if (!field.name) return;

  field.addEventListener('blur', () => validateField(field));
  const liveEvent = (field.type === 'checkbox' || field.tagName === 'SELECT') ? 'change' : 'input';
  field.addEventListener(liveEvent, () => {
    if (field.classList.contains('is-invalid') || field.classList.contains('is-valid')) validateField(field);
  });
});

// Password changes must also re-check the confirm field
form.elements.password.addEventListener('input', (e) => {
  updateStrength(e.target.value);
  const confirm = form.elements.confirmPassword;
  if (confirm.value !== '') validateField(confirm);
});

/* ---------- Show / hide password ---------- */
document.querySelectorAll('.pw-toggle').forEach((btn) => {
  btn.addEventListener('click', () => {
    const input = document.getElementById(btn.dataset.target);
    const showing = input.type === 'text';
    input.type = showing ? 'password' : 'text';
    btn.innerHTML = showing ? '<i class="bi bi-eye"></i>' : '<i class="bi bi-eye-slash"></i>';
    btn.setAttribute('aria-label', showing ? 'Show password' : 'Hide password');
  });
});

/* ---------- Submit ---------- */
form.addEventListener('submit', (event) => {
  event.preventDefault();                       // always stop the browser's own submit
  successBox.classList.add('d-none');

  let firstInvalid = null;
  Array.from(form.elements).forEach((field) => {
    if (!field.name) return;
    const ok = validateField(field);            // every field is checked (no early exit)
    if (!ok && firstInvalid === null) firstInvalid = field;
  });

  if (firstInvalid) {                           // validation failed: do not submit
    firstInvalid.focus();
    return;
  }

  // All rules passed: send the data to the server (POST /api/register).
  // The server checks the rules again and saves the user in PostgreSQL.
  const submitBtn = form.querySelector('button[type="submit"]');
  submitBtn.disabled = true;

  const data = {
    fullName: form.elements.fullName.value.trim(),
    phone: form.elements.phone.value.trim(),
    email: form.elements.email.value.trim(),
    branch: form.elements.branch.value,
    address: form.elements.address.value.trim(),
    password: form.elements.password.value
  };

  fetch('/api/register', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  })
    .then(async (res) => ({ ok: res.ok, body: await res.json() }))
    .then(({ ok, body }) => {
      if (!ok) {
        // Show the server's message under the right field (for example "email already registered")
        const serverErrors = body.errors || {};
        const names = Object.keys(serverErrors);
        if (names.length > 0) {
          names.forEach((name) => {
            const el = document.getElementById(name + '-error');
            if (el) el.textContent = serverErrors[name];
            if (form.elements[name]) form.elements[name].classList.add('is-invalid');
          });
          form.elements[names[0]].focus();
        } else {
          successBox.innerHTML = '<i class="bi bi-exclamation-circle-fill"></i><div>' + (body.error || 'Something went wrong.') + '</div>';
          successBox.classList.add('is-error');
          successBox.classList.remove('d-none');
        }
        return;
      }

      const firstName = data.fullName.split(/\s+/)[0];
      successBox.classList.remove('is-error');
      successBox.innerHTML = `<i class="bi bi-check-circle-fill"></i>
        <div><b>Welcome to Zaika, ${firstName.replace(/[<>&"']/g, '')}!</b><br>
        Your account has been created. You can now order from the ${data.branch} branch.
        Taking you to your dashboard...</div>`;
      successBox.classList.remove('d-none');
      successBox.scrollIntoView({ behavior: 'smooth', block: 'center' });

      form.reset();
      form.querySelectorAll('.is-valid, .is-invalid').forEach((el) => el.classList.remove('is-valid', 'is-invalid'));
      form.querySelectorAll('.field-error').forEach((el) => { el.textContent = ''; });
      updateStrength('');
      setTimeout(() => { window.location.href = '/user/dashboard'; }, 2000);
    })
    .catch(() => {
      successBox.innerHTML = '<i class="bi bi-exclamation-circle-fill"></i><div>Could not reach the server. Is it running?</div>';
      successBox.classList.remove('d-none');
    })
    .finally(() => { submitBtn.disabled = false; });
});
