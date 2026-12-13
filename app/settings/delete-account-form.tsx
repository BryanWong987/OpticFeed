'use client';

import { useActionState, useState } from 'react';
import { deleteAccount } from '@/app/actions/account';

export default function DeleteAccountForm() {
    const [isOpen, setIsOpen] = useState(false);
    const [state, formAction, pending] = useActionState(deleteAccount, undefined);

    return (
        <div className="py-5">
            <div className="flex items-center justify-between gap-4">
                <div>
                    <h3 className="font-medium text-foreground">
                        Delete Account
                    </h3>
                    <p className="text-sm text-muted">
                        Permanently delete your OpticFeed account.
                    </p>
                </div>

                <button
                    type="button"
                    onClick={() => setIsOpen(!isOpen)}
                    className="shrink-0 rounded-md border border-red-300 px-4 py-2 text-sm font-medium text-red-700 transition-colors hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950"
                >
                    {isOpen ? 'Cancel' : 'Delete Account'}
                </button>
            </div>

            {isOpen && (
                <form action={formAction} className="mt-5 space-y-4">
                    <p className="text-sm text-red-700 dark:text-red-400">
                        This permanently deletes your account, profile picture,
                        posts, and comments. This cannot be undone.
                    </p>

                    <div>
                        <label
                            htmlFor="deleteAccountPassword"
                            className="mb-2 block text-sm font-medium text-foreground"
                        >
                            Current Password
                        </label>
                        <input
                            id="deleteAccountPassword"
                            name="currentPassword"
                            type="password"
                            autoComplete="current-password"
                            required
                            disabled={pending}
                            className="w-full rounded-md border border-border bg-background px-3 py-2 text-foreground outline-none focus:border-accent focus:ring-1 focus:ring-accent"
                        />
                    </div>

                    <label className="flex items-start gap-2 text-sm text-foreground">
                        <input
                            type="checkbox"
                            name="confirmDeletion"
                            value="confirmed"
                            required
                            disabled={pending}
                            className="mt-1"
                        />
                        <span>
                            I understand that my account and its content will be
                            permanently deleted.
                        </span>
                    </label>

                    {state?.message && (
                        <p
                            role="alert"
                            aria-live="polite"
                            className="text-sm text-red-700 dark:text-red-400"
                        >
                            {state.message}
                        </p>
                    )}

                    <button
                        type="submit"
                        disabled={pending}
                        className="rounded-md bg-red-600 px-5 py-2 text-sm font-medium text-white transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                        {pending ? 'Deleting Account...' : 'Permanently Delete Account'}
                    </button>
                </form>
            )}
        </div>
    );
}
