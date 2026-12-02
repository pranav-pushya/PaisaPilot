import React, { useState, useEffect } from 'react';
import { useExpense } from '../../context/ExpenseContext';
import { 
  CategoryIcon, 
  AVAILABLE_CATEGORY_ICONS, 
  AVAILABLE_CATEGORY_COLORS 
} from './CategoryIcon';
import { X, Plus, Check, Trash2 } from 'lucide-react';

export const AddCategoryModal = ({
  isOpen,
  onClose,
  onCategoryCreated,
  onCategoryDeleted,
  defaultType = 'expense',
  initialTab = 'create',
}) => {
  const { addCategory, deleteCategory, categories } = useExpense();

  const [activeTab, setActiveTab] = useState(initialTab);
  const [name, setName] = useState('');
  const [type, setType] = useState(defaultType === 'income' ? 'income' : 'expense');
  const [manageFilter, setManageFilter] = useState(defaultType === 'income' ? 'income' : 'expense');
  const [selectedIcon, setSelectedIcon] = useState('Tag');
  const [selectedColor, setSelectedColor] = useState('#6366f1');
  const [confirmDeleteKey, setConfirmDeleteKey] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    const normalizedType = defaultType === 'income' ? 'income' : 'expense';
    setActiveTab(initialTab);
    setType(normalizedType);
    setManageFilter(normalizedType);
    setConfirmDeleteKey(null);
    setError('');
  }, [isOpen, defaultType, initialTab]);

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) {
      setError('Please enter a category name');
      return;
    }

    const alreadyExists = categories.some(
      (c) => c.name.toLowerCase() === trimmed.toLowerCase()
    );
    if (alreadyExists) {
      setError('A category with this name already exists');
      return;
    }

    const newCat = {
      name: trimmed,
      type,
      icon: selectedIcon,
      color: selectedColor,
    };

    await addCategory(newCat);
    if (onCategoryCreated) {
      onCategoryCreated(newCat);
    }

    setName('');
    setError('');
    onClose();
  };

  const handleDelete = async (cat) => {
    await deleteCategory(cat);
    setConfirmDeleteKey(null);
    if (onCategoryDeleted) {
      onCategoryDeleted(cat);
    }
  };

  const filteredCategories = categories.filter((c) =>
    manageFilter === 'all' ? true : c.type === manageFilter
  );

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/60 backdrop-blur-sm animate-fadeIn"
      onClick={onClose}
    >
      <div 
        className="bg-white dark:bg-slate-900 w-full max-w-md rounded-2xl sm:rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="p-4 sm:p-5 flex items-center justify-between border-b border-slate-100 dark:border-slate-800">
          <div className="flex items-center space-x-2.5">
            <div 
              className="w-9 h-9 rounded-xl flex items-center justify-center text-white shadow-md transition-colors"
              style={{ backgroundColor: activeTab === 'create' ? selectedColor : '#6366f1' }}
            >
              <CategoryIcon iconName={activeTab === 'create' ? selectedIcon : 'Tag'} className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                {activeTab === 'create' ? 'Create New Category' : 'Manage Categories'}
              </h3>
              <p className="text-[11px] text-slate-400">
                {activeTab === 'create'
                  ? 'Add a custom category for expenses or income'
                  : 'View or delete any expense or income category'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Mode Switcher */}
        <div className="px-4 sm:px-5 pt-3">
          <div className="grid grid-cols-2 gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl">
            <button
              type="button"
              onClick={() => setActiveTab('create')}
              className={`py-1.5 text-xs font-bold rounded-lg transition flex items-center justify-center space-x-1 ${
                activeTab === 'create'
                  ? 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-sm'
                  : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
              }`}
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add New</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('manage')}
              className={`py-1.5 text-xs font-bold rounded-lg transition flex items-center justify-center space-x-1 ${
                activeTab === 'manage'
                  ? 'bg-white dark:bg-slate-900 text-rose-600 dark:text-rose-400 shadow-sm'
                  : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
              }`}
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Delete / Manage</span>
            </button>
          </div>
        </div>

        {activeTab === 'create' ? (
          /* Create Category Form */
          <form onSubmit={handleSubmit} className="p-4 sm:p-5 space-y-4 max-h-[70vh] overflow-y-auto">
            
            {/* Type Toggle */}
            <div className="grid grid-cols-2 gap-2 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl">
              <button
                type="button"
                onClick={() => setType('expense')}
                className={`py-1.5 text-xs font-bold rounded-lg transition ${
                  type === 'expense'
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                    : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
                }`}
              >
                Expense Category
              </button>
              <button
                type="button"
                onClick={() => setType('income')}
                className={`py-1.5 text-xs font-bold rounded-lg transition ${
                  type === 'income'
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                    : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
                }`}
              >
                Income Category
              </button>
            </div>

            {/* Name Field */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Category Name
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  if (error) setError('');
                }}
                placeholder="e.g. Gym & Fitness, Pet Care, Gaming"
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                autoFocus
              />
              {error && <p className="text-[11px] text-rose-500 mt-1">{error}</p>}
            </div>

            {/* Color Selector */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Theme Color
              </label>
              <div className="flex flex-wrap gap-2">
                {AVAILABLE_CATEGORY_COLORS.map((col) => (
                  <button
                    key={col}
                    type="button"
                    onClick={() => setSelectedColor(col)}
                    className={`w-7 h-7 rounded-lg transition-transform flex items-center justify-center text-white ${
                      selectedColor === col ? 'scale-110 ring-2 ring-indigo-500 ring-offset-2 dark:ring-offset-slate-900' : 'hover:scale-105'
                    }`}
                    style={{ backgroundColor: col }}
                  >
                    {selectedColor === col && <Check className="w-3.5 h-3.5" />}
                  </button>
                ))}
              </div>
            </div>

            {/* Icon Selector */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Select Icon
              </label>
              <div className="grid grid-cols-6 gap-2 max-h-36 overflow-y-auto p-1 bg-slate-50 dark:bg-slate-800/40 rounded-xl border border-slate-100 dark:border-slate-800">
                {AVAILABLE_CATEGORY_ICONS.map((iName) => {
                  const isSelected = selectedIcon === iName;
                  return (
                    <button
                      key={iName}
                      type="button"
                      onClick={() => setSelectedIcon(iName)}
                      className={`p-2 rounded-lg flex items-center justify-center transition ${
                        isSelected
                          ? 'bg-indigo-600 text-white shadow-md'
                          : 'text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700'
                      }`}
                    >
                      <CategoryIcon iconName={iName} className="w-4 h-4" />
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Footer Buttons */}
            <div className="flex items-center justify-end space-x-2 pt-2 border-t border-slate-100 dark:border-slate-800">
              <button
                type="button"
                onClick={onClose}
                className="px-3.5 py-2 text-xs font-semibold text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="flex items-center space-x-1.5 px-4 py-2 text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl shadow-md shadow-indigo-600/25 active:scale-95 transition"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Category</span>
              </button>
            </div>

          </form>
        ) : (
          /* Manage / Delete Categories Tab */
          <div className="p-4 sm:p-5 space-y-3">
            {/* Filter Pills */}
            <div className="grid grid-cols-3 gap-1.5 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl">
              {[
                { key: 'expense', label: 'Expense' },
                { key: 'income', label: 'Income' },
                { key: 'all', label: 'All' },
              ].map((item) => (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => {
                    setManageFilter(item.key);
                    setConfirmDeleteKey(null);
                  }}
                  className={`py-1.5 text-xs font-bold rounded-lg transition ${
                    manageFilter === item.key
                      ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                      : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>

            {/* Category List */}
            <div className="space-y-2 max-h-[50vh] overflow-y-auto pr-0.5">
              {filteredCategories.length === 0 ? (
                <div className="py-8 text-center text-xs text-slate-400">
                  No categories found. Switch to <strong>Add New</strong> to create one.
                </div>
              ) : (
                filteredCategories.map((cat) => {
                  const itemKey = cat.id || cat.name;
                  const isConfirming = confirmDeleteKey === itemKey;

                  return (
                    <div
                      key={itemKey}
                      className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-800"
                    >
                      <div className="flex items-center space-x-2.5 min-w-0">
                        <div
                          className="w-8 h-8 rounded-lg flex items-center justify-center text-white shrink-0 shadow-sm"
                          style={{ backgroundColor: cat.color || '#6366f1' }}
                        >
                          <CategoryIcon iconName={cat.icon || 'Tag'} className="w-4 h-4" />
                        </div>
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-slate-800 dark:text-slate-100 truncate">
                            {cat.name}
                          </p>
                          <span className={`text-[10px] font-semibold uppercase ${
                            cat.type === 'income'
                              ? 'text-emerald-600 dark:text-emerald-400'
                              : 'text-rose-500 dark:text-rose-400'
                          }`}>
                            {cat.type}
                          </span>
                        </div>
                      </div>

                      {isConfirming ? (
                        <div className="flex items-center space-x-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => handleDelete(cat)}
                            className="px-2.5 py-1 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-[11px] font-bold transition"
                          >
                            Delete
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteKey(null)}
                            className="px-2 py-1 rounded-lg bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-300 text-[11px] font-semibold transition"
                          >
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteKey(itemKey)}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition shrink-0"
                          title={`Delete ${cat.name}`}
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  );
                })
              )}
            </div>

            <div className="flex items-center justify-end pt-2 border-t border-slate-100 dark:border-slate-800">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition"
              >
                Done
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
