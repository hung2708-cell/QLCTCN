const CRED_KEY = (uid) => `qlct_webauthn_cred_${uid}`;

const bufferToBase64Url = (buffer) => {
  const bytes = new Uint8Array(buffer);
  let binary = '';
  for (let i = 0; i < bytes.byteLength; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
};

const base64UrlToBuffer = (base64url) => {
  const padding = '='.repeat((4 - (base64url.length % 4)) % 4);
  const base64 = (base64url + padding).replace(/-/g, '+').replace(/_/g, '/');
  const raw = atob(base64);
  const output = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i += 1) {
    output[i] = raw.charCodeAt(i);
  }
  return output.buffer;
};

export const hashPin = async (pin) => {
  const text = `qlct_pin_v1_${String(pin)}`;
  if (window.crypto?.subtle) {
    const data = new TextEncoder().encode(text);
    const digest = await window.crypto.subtle.digest('SHA-256', data);
    return Array.from(new Uint8Array(digest))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }
  // Fallback for non-secure contexts
  let hash = 0;
  for (let i = 0; i < text.length; i += 1) {
    hash = (hash << 5) - hash + text.charCodeAt(i);
    hash |= 0;
  }
  return `fallback_${hash}`;
};

export const isWebAuthnSupported = async () => {
  if (
    typeof window === 'undefined' ||
    !window.PublicKeyCredential ||
    !navigator.credentials
  ) {
    return false;
  }
  try {
    return await window.PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable();
  } catch {
    return false;
  }
};

export const hasStoredBiometric = (uid) => {
  if (!uid) return false;
  return Boolean(localStorage.getItem(CRED_KEY(uid)));
};

export const removeBiometricCredential = (uid) => {
  if (!uid) return;
  localStorage.removeItem(CRED_KEY(uid));
};

export const registerBiometricCredential = async (uid, emailOrName = 'Người dùng') => {
  const supported = await isWebAuthnSupported();
  if (!supported) {
    throw new Error(
      'Thiết bị hoặc trình duyệt hiện tại không hỗ trợ sinh trắc học (cần HTTPS hoặc thiết bị có vân tay/FaceID).'
    );
  }

  const challenge = new Uint8Array(32);
  window.crypto.getRandomValues(challenge);
  const userId = new TextEncoder().encode(uid);

  const credential = await navigator.credentials.create({
    publicKey: {
      challenge,
      rp: {
        name: 'Sổ Chi Tiêu & Nhắc Việc',
        id: window.location.hostname,
      },
      user: {
        id: userId,
        name: emailOrName,
        displayName: emailOrName,
      },
      pubKeyCredParams: [
        { alg: -7, type: 'public-key' }, // ES256
        { alg: -257, type: 'public-key' }, // RS256
      ],
      authenticatorSelection: {
        authenticatorAttachment: 'platform',
        userVerification: 'required',
        residentKey: 'preferred',
      },
      timeout: 60000,
    },
  });

  if (!credential) {
    throw new Error('Không thể tạo khóa sinh trắc học.');
  }

  const credId = bufferToBase64Url(credential.rawId);
  localStorage.setItem(CRED_KEY(uid), credId);
  return credId;
};

export const verifyBiometricCredential = async (uid) => {
  const credId = localStorage.getItem(CRED_KEY(uid));
  if (!credId) {
    throw new Error('Chưa đăng ký vân tay/khuôn mặt trên thiết bị này.');
  }

  const challenge = new Uint8Array(32);
  window.crypto.getRandomValues(challenge);

  const assertion = await navigator.credentials.get({
    publicKey: {
      challenge,
      allowCredentials: [
        {
          id: base64UrlToBuffer(credId),
          type: 'public-key',
          transports: ['internal'],
        },
      ],
      userVerification: 'required',
      timeout: 60000,
    },
  });

  return Boolean(assertion);
};
