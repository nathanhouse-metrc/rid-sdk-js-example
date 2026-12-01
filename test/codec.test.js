/**
 * Encode and Decode (public/codec.js). These run in the browser page; Node
 * resolves the same SDK imports from the installed package.
 */

import assert from 'node:assert/strict';
import { describe, test } from 'node:test';

import { RetailIdPair } from '@metrc/retailid';

import { decode, encode, randomBatchId } from '../public/codec.js';

const fieldsOf = (outcome) => Object.fromEntries(outcome.fields);

describe('encode', () => {
  test('a known vector', () => {
    let outcome = encode({ batchId: 'abcdef012345670000027190', index: '1', domain: '1a4.com', encoding: 'base36' });
    assert.equal(outcome.url, 'HTTPS://1A4.COM/10NOIEYKAJDG6CF0EXGJL');
    outcome = encode({ batchId: 'abcdef012345670000027190', index: '1', domain: 'example.com', encoding: 'base64' });
    assert.ok(outcome.url.startsWith('https://example.com/'));
    const pair = new RetailIdPair(outcome.url);
    assert.deepEqual([pair.batchId.toHexString(), pair.index], ['abcdef012345670000027190', 1]);
  });

  test('rejects bad input', () => {
    assert.throws(() => encode({ batchId: 'xyz', index: '1' }));
    assert.throws(() => encode({ batchId: 'abcdef012345670000027190', index: '-1' }), /whole number/);
  });

  test('random batch IDs are valid ObjectIds', () => {
    assert.match(randomBatchId(), /^[0-9a-f]{24}$/);
  });
});

describe('decode', () => {
  test('encode then decode round trip', () => {
    const encoded = encode({ batchId: 'abcdef012345670000027190', index: '300', encoding: 'base64' });
    const fields = fieldsOf(decode({ url: encoded.url }));
    assert.equal(fields['Batch ID'], 'abcdef012345670000027190');
    assert.equal(fields.Index, '300');
    assert.match(fields['Detected encoding'], /base64/);
  });

  test('a known vector', () => {
    const fields = fieldsOf(decode({ url: 'HTTPS://1A4.COM/10NOIEYKAJDG6CF0EXGJL' }));
    assert.equal(fields['Batch ID'], 'abcdef012345670000027190');
    assert.equal(fields.Index, '1');
    assert.equal(fields['Detected encoding'], 'base36');
    assert.equal(fields['Known Retail ID prefix'], 'yes');
  });

  test('base64 codes containing "-" and "_"', () => {
    // URL-safe Base64 codes with '-' or '_' are not valid Base36; the SDK falls back to Base64.
    const cases = [
      ['https://1a4.com/GkBgMAAgCBAAAGYJ-AE', '248'],
      ['GkBgMAAgCBAAAGYJ_38', '16383'],
    ];
    for (const [url, index] of cases) {
      for (const strict of [false, true]) {
        const fields = fieldsOf(decode({ url, strict }));
        assert.equal(fields['Batch ID'], '1a4060300020081000006609', `${url} strict=${strict}`);
        assert.equal(fields.Index, index);
        assert.match(fields['Detected encoding'], /base64/);
      }
    }
  });

  test('rejects bad input', () => {
    assert.throws(() => decode({ url: 'https://1a4.com/!!' }));
    assert.throws(() => decode({ url: '  ' }), /Enter a Retail ID URL/);
  });
});
