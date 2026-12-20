"use client"

/**
 * User Selector Component
 *
 * Allows selecting which household member to view net worth for.
 * Displays user avatars with colors for easy identification.
 */

import { Card, CardContent } from "@/components/ui/card"
import { User } from "@prisma/client"

interface UserSelectorProps {
  users: User[]
  selectedUserId: string | null
  onSelectUser: (userId: string) => void
}

export function UserSelector({ users, selectedUserId, onSelectUser }: UserSelectorProps) {
  return (
    <Card className="border border-border bg-card shadow-sm dark:border-border">
      <CardContent className="pt-6">
        <h2 className="text-lg font-semibold text-foreground mb-4">Select Household Member</h2>
        <p className="text-sm text-muted-foreground mb-4">
          Choose whose net worth you'd like to view
        </p>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {users.map((user) => (
            <button
              key={user.id}
              onClick={() => onSelectUser(user.id)}
              className={`
                flex flex-col items-center gap-2 p-4 rounded-lg border-2 transition-all duration-200
                ${
                  selectedUserId === user.id
                    ? "border-primary bg-muted shadow-md"
                    : "border-border bg-muted hover:border-border hover:bg-muted dark:border-border dark:bg-muted dark:hover:border-border dark:hover:bg-muted"
                }
              `}
            >
              {/* User Avatar */}
              <div
                className="w-16 h-16 rounded-full flex items-center justify-center text-white text-2xl font-bold"
                style={{ backgroundColor: user.color }}
              >
                {user.name.charAt(0).toUpperCase()}
              </div>

              {/* User Name */}
              <span className="text-sm font-medium text-foreground">{user.name}</span>

              {/* Selected Indicator */}
              {selectedUserId === user.id && (
                <span className="text-xs text-primary font-medium">Selected</span>
              )}
            </button>
          ))}
        </div>
      </CardContent>
    </Card>
  )
}
