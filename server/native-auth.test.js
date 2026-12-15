import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createHash, generateKeyPairSync, randomBytes, sign } from 'node:crypto';
import { nativeAuth } from './native-auth.js';

const { privateKey, publicKey } = generateKeyPairSync('rsa', { modulusLength: 2048 });
const jwk = { ...publicKey.export({ format: 'jwk' }), kid: 'fixture', alg: 'RS256', use: 'sig' };
const random = () => randomBytes(32).toString('base64url');
const hash = text => createHash('sha256').update(text).digest('base64url');
const residents = ['James', 'Stephen', 'Debug', 'Skye'].map((resident, i) => ({ resident,
  subject: 'subject-' + i, account: 'review-' + i, characterId: `00000000-0000-4000-8000-00000000000${i}` }));
export const fixtureConfig = { issuer: 'https://idp.invalid', clientId: 'commons-native', authorizationEndpoint: 'https://idp.invalid/authorize',
  tokenEndpoint: 'https://idp.invalid/token', jwksUri: 'https://idp.invalid/jwks', residents };

function fixture(t, patch = {}, options = {}) {
  let clock = 1800000000000, claimsPatch = {}, headerPatch = {}, jwtOverride;
  let nonce;
  const config = { ...fixtureConfig, ...patch };
  const auth = nativeAuth(config, { now: () => clock, findResident: account => ({ id: residents.find(row => row.account === account)?.characterId }),
    fetcher: async (url, request) => {
      if (url.endsWith('/jwks')) return Response.json({ keys: [jwk] });
      assert.equal(request.body.get('client_secret'), null);
      assert.equal(request.body.get('client_id'), config.clientId);
      assert.equal(request.redirect, 'error');
      const head = Buffer.from(JSON.stringify({ alg: 'RS256', kid: 'fixture', ...headerPatch })).toString('base64url');
      const payload = Buffer.from(JSON.stringify({ iss: config.issuer, sub: residents[0].subject, aud: config.clientId,
        iat: clock / 1000, exp: clock / 1000 + 300, nonce, ...claimsPatch })).toString('base64url');
      const token = head + '.' + payload + '.' + sign('RSA-SHA256', Buffer.from(head + '.' + payload), privateKey).toString('base64url');
      return Response.json({ id_token: jwtOverride ?? token });
    }, ...options });
  t.after(() => auth.close());
  function begin() {
    const verifier = random(), state = random(); nonce = random();
    const redirectUri = 'http://127.0.0.1:52341/callback';
    const { transaction, authorizationUrl } = auth.authorize({ redirectUri, state, nonce, challenge: hash(verifier) });
    const url = new URL(authorizationUrl);
    assert.equal(url.searchParams.get('scope'), 'openid');
    assert.equal(url.searchParams.get('code_challenge_method'), 'S256');
    return { transaction, verifier, state, redirectUri, code: random() };
  }
  const request = session => ({ rawHeaders: ['Authorization', 'Bearer ' + session], headers: { authorization: 'Bearer ' + session } });
  return { auth, begin, request, advance: ms => clock += ms, patchClaims: patch => claimsPatch = patch, patchHeader: patch => headerPatch = patch,
    override: jwt => jwtOverride = jwt };
}

test('public PKCE login maps only stable issuer+subject to existing resident; logout closes sockets', async t => {
  const f = fixture(t), body = f.begin();
  const result = await f.auth.exchange(body);
  assert.deepEqual(result.scope, ['world', 'release']);
  assert.equal(result.characterId, residents[0].characterId);
  const request = f.request(result.session);
  assert.equal(f.auth.authenticate(request).account, residents[0].account);
  let code;
  f.auth.track(request, { close: value => code = value, once() {} });
  f.auth.logout(request);
  assert.equal(code, 4003); assert.equal(f.auth.authenticate(request), null);
  await assert.rejects(f.auth.exchange(body), /expired|mismatch/);
});

test('expired sessions revoke their world connection and cannot download', async t => {
  const f = fixture(t), result = await f.auth.exchange(f.begin());
  let code; f.auth.track(f.request(result.session), { close: value => code = value, once() {} });
  f.advance(301000);
  assert.equal(f.auth.authenticate(f.request(result.session)), null); assert.equal(code, 4003);
});

for (const [name, patch] of Object.entries({ expiry: { exp: 1 }, issuer: { iss: 'https://attacker.invalid' },
  audience: { aud: 'other' }, azp: { aud: ['commons-native', 'other'], azp: 'other' }, nonce: { nonce: 'other' },
  future: { iat: 1800000061 }, notBefore: { nbf: 1800000061 }, missingSubject: { sub: null }, stranger: { sub: 'unregistered' } })) {
  test('rejects signed token with invalid ' + name, async t => {
    const f = fixture(t); f.patchClaims(patch);
    await assert.rejects(f.auth.exchange(f.begin()));
  });
}
for (const header of [{ alg: 'none' }, { kid: 'unknown' }, { jku: 'https://attacker.invalid/keys' }, { crit: ['whatever'] }]) {
  test('rejects unsupported/untrusted token header ' + JSON.stringify(header), async t => {
    const f = fixture(t); f.patchHeader(header); await assert.rejects(f.auth.exchange(f.begin()));
  });
}

test('tampered signature, replay, mismatched PKCE/state/redirect and expired transaction fail closed', async t => {
  const f = fixture(t);
  f.override('eyJhbGciOiJSUzI1NiIsImtpZCI6ImZpeHR1cmUifQ.e30.AAAA');
  await assert.rejects(f.auth.exchange(f.begin()), /signature/);
  f.override(undefined);
  for (const patch of [{ verifier: random() }, { state: random() }, { redirectUri: 'http://127.0.0.1:52342/callback' }]) {
    const body = f.begin(); await assert.rejects(f.auth.exchange({ ...body, ...patch }));
    await assert.rejects(f.auth.exchange(body));
  }
  const body = f.begin(); f.advance(180001); await assert.rejects(f.auth.exchange(body));
  assert.throws(() => f.auth.authorize({ redirectUri: 'https://attacker.invalid/callback' }));
  assert.throws(() => f.auth.authorize({ redirectUri: 'http://localhost:5000/callback' }));
});

test('binding mismatch cannot create/migrate a character, malformed config rejected', async t => {
  const f = fixture(t, {}, { findResident: () => ({ id: 'different-character' }) });
  await assert.rejects(f.auth.exchange(f.begin()), /binding/);
  assert.throws(() => nativeAuth({ ...fixtureConfig, residents: residents.slice(0, 3) }));
  assert.throws(() => nativeAuth({ ...fixtureConfig, issuer: 'http://idp.invalid' }));
  assert.throws(() => nativeAuth({ ...fixtureConfig, tokenEndpoint: 'https://other.invalid/token' }));
});
