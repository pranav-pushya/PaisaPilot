import React, { useState, useEffect, useMemo } from 'react';
import { useExpense } from '../../context/ExpenseContext';
import { PAYMENT_MODES, formatINR } from '../../utils/formatters';
import { validateUdhaarSplits } from '../../utils/udhaar';
import { CategoryIcon, PaymentModeIcon } from '../common/CategoryIcon';
import { AddCategoryModal } from '../common/AddCategoryModal';
import { 
  X, 
  Check, 
  Calendar, 
  FileText, 
  Tag, 
  CreditCard,
  Plus,
  Compass,
  Pencil,
  Trash2,
  Users,
} from 'lucide-react';

export const EditTransactionModal = ({ isOpen, transaction, onClose }) => {
  const {
    categories,
    updateTransaction,
    trips,
    receivables,
    syncReceivablesForTransaction,
  } = useExpense();

  const [amount, setAmount] = useState('');
  const [type, setType] = useState('expense');
  const [categoryName, setCategoryName] = useState('Food & Dining');
  const [paymentMode, setPaymentMode] = useState('UPI');
  const [fromMode, setFromMode] = useState('UPI');
  const [toMode, setToMode] = useState('Net Banking');
  const [date, setDate] = useState('');
  const [description, setDescription] = useState('');
  const [selectedTripId, setSelectedTripId] = useState('');
  const [isAddCategoryOpen, setIsAddCategoryOpen] = useState(false);
  const [categoryModalTab, setCategoryModalTab] = useState('create');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [splitWithFriends, setSplitWithFriends] = useState(false);
  const [splitRows, setSplitRows] = useState([{ name: '', amount: '' }]);
  const [splitError, setSplitError] = useState('');

  const paidForTransaction = useMemo(() => {
    if (!transaction?.id) return [];
    return receivables.filter(
      (item) => item.transaction_id === transaction.id && item.status === 'paid'
    );
  }, [receivables, transaction?.id]);

  const paidTotal = useMemo(
    () => paidForTransaction.reduce((sum, item) => sum + (Number(item.amount) || 0), 0),
    [paidForTransaction]
  );

  useEffect(() => {
    if (isOpen && transaction) {
      setAmount(String(transaction.amount || ''));
      setType(transaction.type || 'expense');
      setCategoryName(transaction.category_name || 'Food & Dining');
      setPaymentMode(transaction.payment_mode || 'UPI');
      setFromMode(transaction.from_mode || transaction.payment_mode || 'UPI');
      setToMode(transaction.to_mode || 'Net Banking');
      setDate(transaction.date || '');
      setDescription(transaction.description || '');
      setSelectedTripId(transaction.trip_id || '');

      const existingPending = receivables.filter(
        (item) => item.transaction_id === transaction.id && item.status === 'pending'
      );
      if (existingPending.length > 0) {
        setSplitWithFriends(true);
        setSplitRows(
          existingPending.map((item) => ({
            id: item.id,
            name: item.name,
            amount: String(item.amount),
          }))
        );
      } else {
        setSplitWithFriends(false);
        setSplitRows([{ name: '', amount: '' }]);
      }
      setSplitError('');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, transaction?.id]);

  if (!isOpen || !transaction) return null;

  const remainingMax = Math.max(0, (Number(amount) || 0) - paidTotal);
  const splitResult = validateUdhaarSplits(splitRows, remainingMax);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!amount || Number(amount) <= 0) return;
    if (type === 'transfer' && fromMode === toMode) return;

    if (type === 'expense' && splitWithFriends) {
      if (!splitResult.valid) {
        setSplitError(
          paidTotal > 0 && splitResult.total > remainingMax
            ? `Pending amounts plus already received (${formatINR(paidTotal)}) can't exceed the expense total.`
            : splitResult.reason
        );
        return;
      }
    }
    setSplitError('');

    setIsSubmitting(true);
    try {
      const matchedTrip = trips.find((t) => t.id === selectedTripId);
      const nextDescription =
        description.trim() || (type === 'transfer' ? 'Account transfer' : categoryName);

      const savedId = await updateTransaction(transaction.id, {
        amount: parseFloat(amount),
        type,
        category_name: type === 'transfer' ? 'Transfer' : categoryName,
        payment_mode: type === 'transfer' ? fromMode : paymentMode,
        from_mode: type === 'transfer' ? fromMode : null,
        to_mode: type === 'transfer' ? toMode : null,
        date,
        description: nextDescription,
        trip_id: type !== 'transfer' && matchedTrip ? matchedTrip.id : null,
        trip_name: type !== 'transfer' && matchedTrip ? matchedTrip.name : null,
      });

      const hasExistingForTx = receivables.some((item) => item.transaction_id === transaction.id);
      if (type === 'expense' && splitWithFriends) {
        await syncReceivablesForTransaction({
          transactionId: savedId || transaction.id,
          previousTransactionId: transaction.id,
          items: splitResult.entries.map((entry, idx) => {
            const matchedRow = splitRows.filter(
              (row) => String(row.name || '').trim() && Number(row.amount) > 0
            )[idx];
            return { ...entry, id: matchedRow?.id || null };
          }),
          transactionDate: date,
          transactionDescription: nextDescription,
        });
      } else if (hasExistingForTx) {
        await syncReceivablesForTransaction({
          transactionId: savedId || transaction.id,
          previousTransactionId: transaction.id,
          items: [],
          transactionDate: date,
          transactionDescription: nextDescription,
        });
      }

      onClose();
    } catch (err) {
      console.error('Failed to update transaction:', err);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/60 backdrop-blur-sm animate-fadeIn">
      <div 
        className="bg-white dark:bg-slate-900 w-full max-w-lg rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden flex flex-col max-h-[90vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 sm:px-6 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
          <div className="flex items-center space-x-2.5">
            <div className="w-9 h-9 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 flex items-center justify-center border border-indigo-200/60 dark:border-indigo-800/60">
              <Pencil className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white">
                Edit Transaction
              </h3>
              <p className="text-xs text-slate-400">
                Modify transaction details and payment mode
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-full text-slate-400 hover:text-slate-600 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-5 sm:p-6 overflow-y-auto space-y-4">
          
          {/* Expense vs Income Selector */}
          <div className="grid grid-cols-3 gap-2 p-1 bg-slate-100 dark:bg-slate-800 rounded-2xl border border-slate-200/50 dark:border-slate-700/50">
            <button
              type="button"
              onClick={() => setType('expense')}
              className={`py-2 text-xs font-bold rounded-xl transition ${
                type === 'expense'
                  ? 'bg-rose-500 text-white shadow-md shadow-rose-500/25'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900'
              }`}
            >
              Expense
            </button>
            <button
              type="button"
              onClick={() => setType('income')}
              className={`py-2 text-xs font-bold rounded-xl transition ${
                type === 'income'
                  ? 'bg-emerald-600 text-white shadow-md shadow-emerald-600/25'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900'
              }`}
            >
              Income
            </button>
            <button
              type="button"
              onClick={() => setType('transfer')}
              className={`py-2 text-xs font-bold rounded-xl transition ${type === 'transfer' ? 'bg-sky-600 text-white shadow-md' : 'text-slate-600 dark:text-slate-300 hover:text-slate-900'}`}
            >
              Transfer
            </button>
          </div>

          {/* Amount Input */}
          <div>
            <label className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-1.5 uppercase tracking-wider">
              Amount (₹)
            </label>
            <div className="relative">
              <span className="absolute left-4 top-1/2 -translate-y-1/2 text-2xl font-bold text-slate-400">
                ₹
              </span>
              <input
                type="number"
                step="0.01"
                min="0.01"
                required
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="0.00"
                className="w-full pl-10 pr-4 py-3 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-2xl text-2xl font-black text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
          </div>

          {type !== 'transfer' && <>
          {/* Category Dropdown & Add New Category button */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-xs font-bold text-slate-600 dark:text-slate-300 uppercase tracking-wider flex items-center space-x-1">
                <Tag className="w-3.5 h-3.5" />
                <span>Category</span>
              </label>
              <div className="flex items-center space-x-2">
                <button
                  type="button"
                  onClick={() => {
                    setCategoryModalTab('create');
                    setIsAddCategoryOpen(true);
                  }}
                  className="text-xs font-bold text-indigo-600 dark:text-indigo-400 hover:underline flex items-center space-x-1"
                >
                  <Plus className="w-3 h-3" />
                  <span>New</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setCategoryModalTab('manage');
                    setIsAddCategoryOpen(true);
                  }}
                  className="text-xs font-bold text-rose-500 dark:text-rose-400 hover:underline flex items-center space-x-1"
                  title="Delete or manage categories"
                >
                  <Trash2 className="w-3 h-3" />
                  <span>Delete</span>
                </button>
              </div>
            </div>
            <select
              value={categoryName}
              onChange={(e) => {
                const val = e.target.value;
                setCategoryName(val);
                const matchedCat = categories.find((c) => c.name === val);
                if (matchedCat?.type) {
                  setType(matchedCat.type);
                }
              }}
              className="w-full px-3 py-2.5 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-xl text-xs sm:text-sm font-semibold text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              {categories.map((cat) => (
                <option key={cat.id || cat.name} value={cat.name}>
                  {cat.name}
                </option>
              ))}
            </select>
          </div>

          {/* Trip / Hackathon Tag Dropdown */}
          <div>
            <label className="text-xs font-bold text-slate-600 dark:text-slate-300 uppercase tracking-wider flex items-center space-x-1 mb-1.5">
              <Compass className="w-3.5 h-3.5 text-violet-500" />
              <span>Tag to Trip / Hackathon (Optional)</span>
            </label>
            <select
              value={selectedTripId}
              onChange={(e) => setSelectedTripId(e.target.value)}
              className="w-full px-3 py-2.5 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-xl text-xs sm:text-sm font-semibold text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              <option value="">None (Regular Spend)</option>
              {trips.map((trip) => (
                <option key={trip.id} value={trip.id}>
                  {trip.name} (Budget: {formatINR(trip.budget)})
                </option>
              ))}
            </select>
            <p className="text-[10px] text-slate-400 mt-1">
              Tagged expenses count toward the trip budget while continuing to deduct from your payment mode.
            </p>
          </div>
          </>}

          {/* Payment Mode Selector or transfer accounts */}
          {type === 'transfer' ? <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {[['From account', fromMode, setFromMode], ['To account', toMode, setToMode]].map(([label, value, setter]) => (
              <label key={label} className="block text-xs font-bold text-slate-600 dark:text-slate-300">
                {label}
                <select value={value} onChange={(e) => setter(e.target.value)} className="mt-1 w-full px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-900 dark:text-slate-100">
                  {PAYMENT_MODES.map((mode) => <option key={mode} value={mode}>{mode}</option>)}
                </select>
              </label>
            ))}
            {fromMode === toMode && <p className="sm:col-span-2 text-[11px] text-rose-600">Choose two different payment modes.</p>}
          </div> : <div>
            <label className="text-xs font-bold text-slate-600 dark:text-slate-300 uppercase tracking-wider flex items-center space-x-1 mb-1.5">
              <CreditCard className="w-3.5 h-3.5" />
              <span>Payment Mode</span>
            </label>
            <div className="grid grid-cols-3 sm:grid-cols-5 gap-1.5">
              {PAYMENT_MODES.map((mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => setPaymentMode(mode)}
                  className={`py-2 px-1.5 rounded-xl border text-[11px] font-bold flex flex-col items-center space-y-1 transition ${
                    paymentMode === mode
                      ? 'border-indigo-600 bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 shadow-sm'
                      : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/40 text-slate-600 dark:text-slate-400 hover:bg-white dark:hover:bg-slate-800'
                  }`}
                >
                  <PaymentModeIcon mode={mode} className="w-3.5 h-3.5" />
                  <span className="truncate">{mode}</span>
                </button>
              ))}
            </div>
          </div>}

          {/* Date Picker */}
          <div>
            <label className="text-xs font-bold text-slate-600 dark:text-slate-300 uppercase tracking-wider flex items-center space-x-1 mb-1.5">
              <Calendar className="w-3.5 h-3.5" />
              <span>Date</span>
            </label>
            <input
              type="date"
              required
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-full px-3 py-2.5 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-xl text-xs sm:text-sm font-semibold text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          {/* Description / Note */}
          <div>
            <label className="text-xs font-bold text-slate-600 dark:text-slate-300 uppercase tracking-wider flex items-center space-x-1 mb-1.5">
              <FileText className="w-3.5 h-3.5" />
              <span>Description / Notes</span>
            </label>
            <input
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="e.g. Swiggy order, Metro card recharge"
              className="w-full px-3 py-2.5 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-xl text-xs sm:text-sm font-medium text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          {/* Paid for Someone / Money to Take Back */}
          {type === 'expense' && (
            <div className="rounded-2xl border border-amber-200/90 bg-amber-50/70 p-3 dark:border-amber-900/60 dark:bg-amber-950/20">
              <label className="flex cursor-pointer items-center gap-2 text-xs font-bold text-amber-950 dark:text-amber-200">
                <input
                  type="checkbox"
                  checked={splitWithFriends}
                  onChange={(event) => {
                    const checked = event.target.checked;
                    setSplitWithFriends(checked);
                    setSplitError('');
                    if (checked && splitRows.length === 1 && !splitRows[0].amount && remainingMax > 0) {
                      setSplitRows([{ ...splitRows[0], amount: String(remainingMax) }]);
                    }
                  }}
                  className="h-4 w-4 accent-amber-600"
                />
                <Users className="h-4 w-4 text-amber-600 dark:text-amber-400" />
                <span>Paid for someone · remind me to take money back</span>
              </label>
              {paidForTransaction.length > 0 && (
                <p className="mt-2 text-[11px] font-medium text-emerald-700 dark:text-emerald-300">
                  Already received: {paidForTransaction.map((item) => `${item.name} (${formatINR(item.amount)})`).join(', ')}
                </p>
              )}
              {splitWithFriends && (
                <div className="mt-3 space-y-2">
                  {splitRows.map((row, index) => (
                    <div key={row.id || index} className="grid grid-cols-[1fr,105px,28px] gap-2 items-center">
                      <input
                        aria-label={`Person ${index + 1}`}
                        value={row.name}
                        onChange={(event) =>
                          setSplitRows((prev) =>
                            prev.map((item, i) => (i === index ? { ...item, name: event.target.value } : item))
                          )
                        }
                        placeholder="Person's name (e.g. Rahul)"
                        className="min-w-0 rounded-lg border border-amber-200 bg-white px-2.5 py-2 text-xs text-slate-900 dark:border-amber-800 dark:bg-slate-900 dark:text-white"
                      />
                      <input
                        aria-label={`Amount to take back from person ${index + 1}`}
                        type="number"
                        min="0.01"
                        step="0.01"
                        value={row.amount}
                        onChange={(event) =>
                          setSplitRows((prev) =>
                            prev.map((item, i) => (i === index ? { ...item, amount: event.target.value } : item))
                          )
                        }
                        placeholder="₹ to take"
                        className="min-w-0 rounded-lg border border-amber-200 bg-white px-2 py-2 text-xs text-slate-900 dark:border-amber-800 dark:bg-slate-900 dark:text-white"
                      />
                      <button
                        type="button"
                        aria-label="Remove person"
                        onClick={() =>
                          setSplitRows((prev) =>
                            prev.length > 1 ? prev.filter((_, i) => i !== index) : [{ name: '', amount: '' }]
                          )
                        }
                        className="rounded-lg p-1 text-amber-700 hover:bg-amber-100 dark:text-amber-300 dark:hover:bg-amber-900/50"
                      >
                        <X className="mx-auto h-4 w-4" />
                      </button>
                    </div>
                  ))}
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
                    <button
                      type="button"
                      onClick={() => setSplitRows((prev) => [...prev, { name: '', amount: '' }])}
                      className="text-xs font-bold text-amber-800 hover:underline dark:text-amber-300"
                    >
                      + Add another person
                    </button>
                    {remainingMax > 0 && splitRows.length === 1 && Number(splitRows[0].amount) !== remainingMax && (
                      <button
                        type="button"
                        onClick={() =>
                          setSplitRows([{ ...splitRows[0], amount: String(remainingMax) }])
                        }
                        className="text-[11px] font-bold text-indigo-600 dark:text-indigo-400 hover:underline"
                      >
                        Use {paidTotal > 0 ? 'remaining' : 'full'} {formatINR(remainingMax)}
                      </button>
                    )}
                  </div>
                  <p className="text-[11px] text-amber-800 dark:text-amber-300">
                    Pending to take back: <strong>{formatINR(splitResult.total)}</strong> of this {formatINR(amount)} expense. A top reminder will stay visible until you mark it received.
                  </p>
                  {splitError && (
                    <p role="alert" className="text-xs font-semibold text-rose-600">
                      {splitError}
                    </p>
                  )}
                </div>
              )}
            </div>
          )}

          {/* Action Buttons */}
          <div className="pt-2 flex items-center justify-end space-x-2">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="px-4 py-2.5 rounded-xl text-xs sm:text-sm font-semibold text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting || (type === 'transfer' && fromMode === toMode)}
              className="flex items-center space-x-1.5 px-5 py-2.5 rounded-xl text-xs sm:text-sm font-bold text-white bg-indigo-600 hover:bg-indigo-700 shadow-md shadow-indigo-600/25 active:scale-95 transition disabled:opacity-50"
            >
              <Check className="w-4 h-4" />
              <span>{isSubmitting ? 'Saving...' : 'Save Changes'}</span>
            </button>
          </div>

        </form>
      </div>

      {/* Add / Manage Category Sub-Modal */}
      <AddCategoryModal
        isOpen={isAddCategoryOpen}
        onClose={() => setIsAddCategoryOpen(false)}
        defaultType={type}
        initialTab={categoryModalTab}
        onCategoryCreated={(newCat) => {
          setCategoryName(newCat.name);
          setIsAddCategoryOpen(false);
        }}
        onCategoryDeleted={(deletedCat) => {
          if (categoryName === deletedCat.name) {
            const remaining = categories.filter(
              (c) => c.name !== deletedCat.name && c.type === type
            );
            setCategoryName(remaining[0]?.name || '');
          }
        }}
      />
    </div>
  );
};
