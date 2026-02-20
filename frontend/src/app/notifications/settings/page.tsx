'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';

interface NotificationSettings {
  id: string;
  in_app_enabled: boolean;
  email_enabled: boolean;
  sms_enabled: boolean;
  kakao_enabled: boolean;
}

export default function NotificationSettingsPage() {
  const router = useRouter();
  const [settings, setSettings] = useState<NotificationSettings | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const token = localStorage.getItem('token');
    if (!token) {
      router.push('/login');
      return;
    }

    fetchSettings();
  }, [router]);

  const fetchSettings = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem('token');
      const response = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/api/notifications/settings`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      if (!response.ok) {
        throw new Error('설정을 불러오는데 실패했습니다.');
      }

      const data = await response.json();
      setSettings(data);
    } catch (error) {
      console.error('Failed to fetch settings:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleToggle = async (key: keyof Omit<NotificationSettings, 'id'>) => {
    if (!settings) return;

    const newSettings = {
      ...settings,
      [key]: !settings[key],
    };

    setSettings(newSettings);

    try {
      setSaving(true);
      const token = localStorage.getItem('token');
      const response = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/api/notifications/settings`,
        {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            [key]: newSettings[key],
          }),
        }
      );

      if (!response.ok) {
        throw new Error('설정 저장에 실패했습니다.');
      }
    } catch (error) {
      console.error('Failed to save settings:', error);
      alert('설정 저장에 실패했습니다.');
      // Revert on error
      setSettings(settings);
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center min-h-screen">
        <div className="text-gray-600">로딩 중...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b border-gray-200">
        <div className="max-w-4xl mx-auto px-4 py-4">
          <div className="flex items-center gap-4">
            <Link href="/notifications" className="text-blue-600 hover:underline">
              ← 알림
            </Link>
            <h1 className="text-2xl font-bold text-gray-900">알림 설정</h1>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-4xl mx-auto px-4 py-8">
        <div className="bg-white rounded-lg shadow">
          {/* Header */}
          <div className="p-6 border-b border-gray-200">
            <h2 className="text-xl font-bold text-gray-900 mb-2">알림 채널 설정</h2>
            <p className="text-sm text-gray-600">
              받고 싶은 알림 채널을 선택하세요. 각 채널별로 알림을 켜거나 끌 수 있습니다.
            </p>
          </div>

          {/* Settings List */}
          <div className="divide-y divide-gray-200">
            {/* In-App Notifications */}
            <div className="p-6">
              <div className="flex items-center justify-between">
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-2xl">🔔</span>
                    <h3 className="text-lg font-semibold text-gray-900">인앱 알림</h3>
                  </div>
                  <p className="text-sm text-gray-600">
                    DATCO PMS 내에서 알림을 받습니다. 알림벨 아이콘에 표시됩니다.
                  </p>
                </div>
                <button
                  onClick={() => handleToggle('in_app_enabled')}
                  disabled={saving}
                  className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                    settings?.in_app_enabled ? 'bg-blue-600' : 'bg-gray-200'
                  } ${saving ? 'opacity-50' : ''}`}
                >
                  <span
                    className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                      settings?.in_app_enabled ? 'translate-x-6' : 'translate-x-1'
                    }`}
                  />
                </button>
              </div>
            </div>

            {/* Email Notifications */}
            <div className="p-6">
              <div className="flex items-center justify-between">
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-2xl">📧</span>
                    <h3 className="text-lg font-semibold text-gray-900">이메일 알림</h3>
                  </div>
                  <p className="text-sm text-gray-600">
                    등록된 이메일 주소로 알림을 받습니다. 중요한 알림은 이메일로도 전송됩니다.
                  </p>
                </div>
                <button
                  onClick={() => handleToggle('email_enabled')}
                  disabled={saving}
                  className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                    settings?.email_enabled ? 'bg-blue-600' : 'bg-gray-200'
                  } ${saving ? 'opacity-50' : ''}`}
                >
                  <span
                    className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                      settings?.email_enabled ? 'translate-x-6' : 'translate-x-1'
                    }`}
                  />
                </button>
              </div>
            </div>

            {/* SMS Notifications */}
            <div className="p-6 opacity-50">
              <div className="flex items-center justify-between">
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-2xl">📱</span>
                    <h3 className="text-lg font-semibold text-gray-900">
                      SMS 알림 <span className="text-xs text-gray-500">(준비 중)</span>
                    </h3>
                  </div>
                  <p className="text-sm text-gray-600">
                    등록된 전화번호로 문자 메시지 알림을 받습니다.
                  </p>
                </div>
                <button
                  disabled
                  className="relative inline-flex h-6 w-11 items-center rounded-full bg-gray-200 cursor-not-allowed"
                >
                  <span className="inline-block h-4 w-4 transform rounded-full bg-white translate-x-1" />
                </button>
              </div>
            </div>

            {/* Kakao Notifications */}
            <div className="p-6">
              <div className="flex items-center justify-between">
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-2xl">💬</span>
                    <h3 className="text-lg font-semibold text-gray-900">
                      카카오톡 알림 <span className="text-xs text-green-600">(사용 가능)</span>
                    </h3>
                  </div>
                  <p className="text-sm text-gray-600">
                    카카오톡 알림톡으로 실시간 알림을 받습니다. 견적, 계약, 결제 등 주요 이벤트를 즉시 확인하세요.
                  </p>
                </div>
                <button
                  onClick={() => handleToggle('kakao_enabled')}
                  disabled={saving}
                  className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                    settings?.kakao_enabled ? 'bg-blue-600' : 'bg-gray-200'
                  } ${saving ? 'opacity-50' : ''}`}
                >
                  <span
                    className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                      settings?.kakao_enabled ? 'translate-x-6' : 'translate-x-1'
                    }`}
                  />
                </button>
              </div>
            </div>
          </div>

          {/* Info Box */}
          <div className="p-6 bg-blue-50 border-t border-blue-100">
            <div className="flex gap-3">
              <span className="text-xl flex-shrink-0">ℹ️</span>
              <div>
                <h4 className="font-semibold text-blue-900 mb-1">알림 수신 안내</h4>
                <ul className="text-sm text-blue-800 space-y-1">
                  <li>• 인앱 알림은 항상 켜두는 것을 권장합니다.</li>
                  <li>• 이메일 알림은 긴급하거나 중요한 알림에만 발송됩니다.</li>
                  <li>• 카카오톡 알림은 등록된 전화번호로 알림톡이 발송됩니다.</li>
                  <li>• SMS 알림은 추후 제공될 예정입니다.</li>
                  <li>• 알림 설정은 언제든지 변경할 수 있습니다.</li>
                </ul>
              </div>
            </div>
          </div>
        </div>

        {/* Additional Settings (Future) */}
        <div className="mt-6 bg-white rounded-lg shadow p-6">
          <h2 className="text-xl font-bold text-gray-900 mb-4">알림 타입별 설정</h2>
          <p className="text-sm text-gray-600 mb-4">
            향후 업데이트에서 알림 타입별로 세부적인 설정이 가능합니다.
          </p>
          <div className="space-y-3 opacity-50">
            <div className="flex items-center justify-between p-3 bg-gray-50 rounded">
              <span className="text-sm font-medium text-gray-700">프로젝트 관련 알림</span>
              <span className="text-xs text-gray-500">준비 중</span>
            </div>
            <div className="flex items-center justify-between p-3 bg-gray-50 rounded">
              <span className="text-sm font-medium text-gray-700">견적 관련 알림</span>
              <span className="text-xs text-gray-500">준비 중</span>
            </div>
            <div className="flex items-center justify-between p-3 bg-gray-50 rounded">
              <span className="text-sm font-medium text-gray-700">계약 관련 알림</span>
              <span className="text-xs text-gray-500">준비 중</span>
            </div>
            <div className="flex items-center justify-between p-3 bg-gray-50 rounded">
              <span className="text-sm font-medium text-gray-700">결제 관련 알림</span>
              <span className="text-xs text-gray-500">준비 중</span>
            </div>
            <div className="flex items-center justify-between p-3 bg-gray-50 rounded">
              <span className="text-sm font-medium text-gray-700">클레임 관련 알림</span>
              <span className="text-xs text-gray-500">준비 중</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
