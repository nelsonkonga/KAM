import test from 'node:test'
import assert from 'node:assert/strict'
import { digitsPhone, fieldErrorsFromApi, looksLikeEmail, validateRegister } from './forms.js'

test('looksLikeEmail rejects incomplete addresses', () => {
  assert.equal(looksLikeEmail('a@'), false)
  assert.equal(looksLikeEmail('a@b'), false)
  assert.equal(looksLikeEmail('nom@ecole.edu'), true)
})

test('digitsPhone normalizes 00 prefix', () => {
  assert.equal(digitsPhone('00237612345678'), '+237612345678')
})

test('validateRegister lists every failing field', () => {
  const reasons = validateRegister({
    fullName: '',
    email: 'not-an-email',
    password: 'short',
    matricule: 'A',
    phone: '12',
    inviteCode: '',
    className: '',
  }, { joinOnly: true })
  assert.deepEqual(Object.keys(reasons), ['fullName', 'matricule', 'phone', 'email', 'password', 'inviteCode'])
})

test('fieldErrorsFromApi maps reasons', () => {
  const row = fieldErrorsFromApi({ data: { fields: ['phone', 'email'], reasons: { phone: 'taken' } } })
  assert.equal(row.phone, 'taken')
  assert.equal(row.email, 'invalid')
})
