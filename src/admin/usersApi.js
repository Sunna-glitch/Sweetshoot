import { invokeFunction } from '../lib/functions.js'

// Gestión de cuentas mediante la función de servidor "admin-users".
const call = (action, payload = {}) => invokeFunction('admin-users', { action, ...payload })

export const listUsers = () => call('list')
export const createUser = (user) => call('create', user)
export const updateUser = (id, changes) => call('update', { id, ...changes })
export const setUserActive = (id, active) => call('set-active', { id, active })
