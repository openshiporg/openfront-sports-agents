import { trackingFields } from "./trackingFields";
import { list } from '@keystone-6/core'
import { allOperations } from '@keystone-6/core/access'
import { checkbox, relationship, text } from '@keystone-6/core/fields'

import { isSignedIn, permissions, permissionNames, canFilterPeople } from '../access'

export const Role = list({
  access: {
    operation: {
      ...allOperations(permissions.canManageRoles),
      query: isSignedIn,
    },
  },
  ui: {
    isHidden: args => !permissions.canManageRoles(args),
    hideCreate: args => !permissions.canManageRoles(args),
    hideDelete: args => !permissions.canManageRoles(args),
    listView: {
      initialColumns: ['name', 'assignedTo'],
    },
    itemView: {
      defaultFieldMode: args => (permissions.canManageRoles(args) ? 'edit' : 'read'),
    },
  },
  fields: {
    ...trackingFields,
    name: text({ validation: { isRequired: true } }),
    ...Object.fromEntries(permissionNames.map(name => [name, checkbox({defaultValue:false})])),
    assignedTo: relationship({
      ref: 'User.role',
      isFilterable: canFilterPeople,
      many: true,
      ui: {
        itemView: { fieldMode: 'read' },
      },
    }),
  },
});