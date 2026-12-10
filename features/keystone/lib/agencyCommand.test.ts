import test from 'node:test'
import assert from 'node:assert/strict'
import { authorizeAthlete } from './agencyCommand'

const athlete = { id: 'a1', leadAgentId: 'agent', supportStaff: [{ id: 'rep' }] }
const tx = { athlete: { findUnique: async () => athlete } }
const ctx = (itemId: string, role: Record<string, boolean>) => ({ session: { itemId, data: { role } } })

test('one permission: the role must hold it', async () => {
  await assert.rejects(authorizeAthlete(tx, ctx('agent', { canManageEndorsements: true }), 'a1', 'canManageCommissions'), /Not authorized/)
  assert.equal((await authorizeAthlete(tx, ctx('agent', { canManageCommissions: true }), 'a1', 'canManageCommissions')).id, 'a1')
})

test('a list of permissions: any one is enough, none is refused', async () => {
  const either = ['canManageEndorsements', 'canManageCommissions'] as const
  assert.equal((await authorizeAthlete(tx, ctx('agent', { canManageEndorsements: true }), 'a1', [...either])).id, 'a1')
  assert.equal((await authorizeAthlete(tx, ctx('finance', { canManageCommissions: true, canViewAllClients: true }), 'a1', [...either])).id, 'a1')
  await assert.rejects(authorizeAthlete(tx, ctx('agent', { canManageContracts: true }), 'a1', [...either]), /Not authorized/)
})

test('holding the permission never opens another agent\'s athlete', async () => {
  await assert.rejects(authorizeAthlete(tx, ctx('someone-else', { canManageEndorsements: true }), 'a1', ['canManageEndorsements', 'canManageCommissions']), /Athlete not found/)
  assert.equal((await authorizeAthlete(tx, ctx('rep', { canManageEndorsements: true }), 'a1', ['canManageEndorsements'])).id, 'a1')
})
