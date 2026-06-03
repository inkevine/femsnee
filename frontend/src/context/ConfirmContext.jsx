/**
 * @file ConfirmContext.jsx
 * @description Application-wide confirmation dialog via React context + Promise API.
 *
 * Replaces window.confirm with an accessible modal (ConfirmModal). Callers await confirm():
 *
 *   const ok = await confirm({ title, message, variant: 'danger' });
 *   if (!ok) return;
 *
 * Provider renders a single ConfirmModal at the root; resolverRef holds the Promise resolve
 * function for the active dialog. setLoading() lets async actions disable buttons while
 * the modal is open (pattern: set loading before API, close on completion).
 */

import { createContext, useCallback, useContext, useRef, useState } from 'react';
import ConfirmModal from '../components/ConfirmModal';

const ConfirmContext = createContext(null);

/** Default modal copy when options omit title/labels */
const DEFAULT_STATE = {
  open: false,
  title: '',
  message: '',
  confirmLabel: 'Confirm',
  cancelLabel: 'Cancel',
  variant: 'primary',
  loading: false,
};

export function ConfirmProvider({ children }) {
  const [state, setState] = useState({ ...DEFAULT_STATE, open: false });
  /** Resolves the Promise returned by confirm() with true (confirm) or false (cancel) */
  const resolverRef = useRef(null);

  /** Close modal and resolve pending Promise */
  const close = useCallback((result) => {
    setState((s) => ({ ...s, open: false, loading: false }));
    const resolve = resolverRef.current;
    resolverRef.current = null;
    if (resolve) resolve(result);
  }, []);

  /**
   * Open confirmation modal; returns Promise<boolean>.
   *
   * @param {object} options
   * @param {string} [options.title]
   * @param {string} [options.message]
   * @param {string} [options.confirmLabel]
   * @param {string} [options.cancelLabel]
   * @param {'primary'|'danger'|'warning'} [options.variant]
   */
  const confirm = useCallback((options) => {
    return new Promise((resolve) => {
      resolverRef.current = resolve;
      setState({
        open: true,
        title: options.title || 'Are you sure?',
        message: options.message || '',
        confirmLabel: options.confirmLabel || 'Confirm',
        cancelLabel: options.cancelLabel || 'Cancel',
        variant: options.variant || 'primary',
        loading: false,
      });
    });
  }, []);

  /** Optional: disable confirm/cancel while destructive action runs */
  const setLoading = useCallback((loading) => {
    setState((s) => ({ ...s, loading }));
  }, []);

  const handleConfirm = () => {
    if (state.loading) return;
    close(true);
  };

  const handleCancel = () => {
    if (state.loading) return;
    close(false);
  };

  return (
    <ConfirmContext.Provider value={{ confirm, setLoading }}>
      {children}
      <ConfirmModal
        open={state.open}
        title={state.title}
        message={state.message}
        confirmLabel={state.confirmLabel}
        cancelLabel={state.cancelLabel}
        variant={state.variant}
        loading={state.loading}
        onConfirm={handleConfirm}
        onCancel={handleCancel}
      />
    </ConfirmContext.Provider>
  );
}

/** @returns {{ confirm: Function, setLoading: Function }} */
export function useConfirm() {
  const ctx = useContext(ConfirmContext);
  if (!ctx) throw new Error('useConfirm must be used within ConfirmProvider');
  return ctx;
}
