import { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { Eye, EyeOff, KeyRound, Loader2, Lock } from 'lucide-react';
import api from '../api/axiosConfig';

const initialPasswords = {
  currentPassword: '',
  newPassword: '',
  confirmPassword: '',
};

const ChangePasswordForm = () => {
  const [passwords, setPasswords] = useState(initialPasswords);
  const [visiblePasswords, setVisiblePasswords] = useState({
    currentPassword: false,
    newPassword: false,
    confirmPassword: false,
  });
  const [message, setMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');

  const mutation = useMutation({
    mutationFn: async (passwordData) => {
      const response = await api.post('/auth/change-password', passwordData);
      return response.data;
    },
    onSuccess: (data) => {
      setMessage(data.message || 'Password changed successfully');
      setErrorMessage('');
      setPasswords(initialPasswords);
    },
    onError: (error) => {
      setMessage('');
      setErrorMessage(error.response?.data?.message || 'Could not change password. Please try again.');
    },
  });

  const updatePassword = (field, value) => {
    setPasswords((current) => ({ ...current, [field]: value }));
  };

  const toggleVisibility = (field) => {
    setVisiblePasswords((current) => ({ ...current, [field]: !current[field] }));
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    setMessage('');
    setErrorMessage('');

    if (passwords.newPassword !== passwords.confirmPassword) {
      setErrorMessage('New passwords do not match');
      return;
    }

    mutation.mutate(passwords);
  };

  const passwordFields = [
    { key: 'currentPassword', label: 'Current Password', placeholder: 'Enter current password', autocomplete: 'current-password' },
    { key: 'newPassword', label: 'New Password', placeholder: 'Enter new password', autocomplete: 'new-password' },
    { key: 'confirmPassword', label: 'Confirm New Password', placeholder: 'Re-enter new password', autocomplete: 'new-password' },
  ];

  return (
    <section className="max-w-xl">
      <h2 className="mb-2 flex items-center gap-2 border-b border-gray-100 pb-4 text-xl font-bold text-gray-900">
        <KeyRound className="h-5 w-5 text-cyan-600" /> Change Password
      </h2>
      <p className="mb-6 text-sm text-gray-500">Enter your current password, then choose a new password.</p>

      {(errorMessage || message) && (
        <div className={`${errorMessage ? 'bg-red-50 text-red-600' : 'bg-green-50 text-green-700'} mb-5 rounded-lg p-3 text-center text-sm font-medium`}>
          {errorMessage || message}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        {passwordFields.map((field) => (
          <label key={field.key} className="block">
            <span className="mb-2 block text-xs font-bold uppercase tracking-wider text-gray-600">
              {field.label}
            </span>
            <span className="relative block">
              <Lock className="absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-gray-400" />
              <input
                type={visiblePasswords[field.key] ? 'text' : 'password'}
                required
                autoComplete={field.autocomplete}
                value={passwords[field.key]}
                onChange={(event) => updatePassword(field.key, event.target.value)}
                className="w-full rounded-xl border border-gray-200 py-3 pl-10 pr-12 text-sm focus:border-cyan-600 focus:outline-none"
                placeholder={field.placeholder}
              />
              <button
                type="button"
                onClick={() => toggleVisibility(field.key)}
                aria-label={`${visiblePasswords[field.key] ? 'Hide' : 'Show'} ${field.label.toLowerCase()}`}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-cyan-700"
              >
                {visiblePasswords[field.key]
                  ? <EyeOff className="h-5 w-5" />
                  : <Eye className="h-5 w-5" />}
              </button>
            </span>
          </label>
        ))}

        <button
          type="submit"
          disabled={mutation.isPending}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-cyan-600 py-3.5 text-sm font-bold text-white shadow-lg shadow-cyan-600/30 transition-colors hover:bg-cyan-700 disabled:opacity-70"
        >
          {mutation.isPending ? <Loader2 className="h-5 w-5 animate-spin" /> : 'Update Password'}
        </button>
      </form>
    </section>
  );
};

export default ChangePasswordForm;
