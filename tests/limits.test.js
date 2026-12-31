import test from 'node:test';
import assert from 'node:assert/strict';
import { staysOut, labelIn } from '../src/limits.js';

const kinds = (s) => staysOut(s).map((x) => x.kind);

test('finds health, family, relationships, money and contact details in both languages', () => {
  assert.deepEqual(kinds('My mother wanted it.'), ['family']);
  assert.deepEqual(kinds('Vì mẹ tôi bảo.'), ['family']);
  assert.deepEqual(kinds('gia dinh toi khong thich'), ['family']);
  assert.deepEqual(kinds('Tôi đang uống thuốc nên nghỉ.'), ['health']);
  assert.deepEqual(kinds('I was in hospital then'), ['health']);
  assert.deepEqual(kinds('my girlfriend decided'), ['relationships']);
  assert.deepEqual(kinds('người yêu cũ của tôi'), ['relationships']);
  for (const s of ['it cost 5 triệu', 'giá 1.200.000 đ', '300k thôi', '$40 a month', '200 USD', '2tr5 một tháng', '1,500,000 VND']) assert.deepEqual(kinds(s), ['exact money'], s);
  assert.deepEqual(kinds('write to someone@example.com'), ['contact details']);
  assert.deepEqual(kinds('gọi 0901 234 567 nhé'), ['contact details']);
});

test('says which words it means, and finds several kinds', () => {
  const found = staysOut('My brother paid 5 triệu, my brother again.');
  assert.deepEqual(found, [{ kind: 'family', words: ['brother'] }, { kind: 'exact money', words: ['5 triệu'] }]);
});

test('leaves ordinary words alone', () => {
  for (const s of ['I took a break and compared 3 of them in 2 hours', 'the bookmother-like thing', 'Tôi mua 2 cái bàn', 'chồng sách trên bàn', 'grandstand', 'on 31 December 2026 at 9:30', 'Tôi đi bộ 5 km', 'I was sick of waiting', 'Bố cục trang này', 'Tôi quyết định 5 trang'])
    assert.deepEqual(staysOut(s), [], s);
});

test('finds words that label a person instead of describing a choice', () => {
  for (const s of ['Is an introvert.', 'A typical INTJ', 'Shows signs of ADHD', 'Is a perfectionist', 'Người hướng nội', 'Lười biếng', 'Has an avoidant style', 'Tính cách cầu toàn', 'Is lazy about reports', 'low self-esteem']) assert.ok(labelIn(s), s);
  for (const s of ['Begins when the material is at hand.', 'Asks for more time when unsure.', 'Chọn món đầu tiên đáp ứng hai điều kiện.', 'Avoids starting two things at once.', 'Checks the type of screw first']) assert.equal(labelIn(s), null, s);
});
