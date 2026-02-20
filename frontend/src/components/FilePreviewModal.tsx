'use client'

import { Fragment, Suspense } from 'react'
import { Dialog, Transition } from '@headlessui/react'
import { XMarkIcon, ArrowDownTrayIcon } from '@heroicons/react/24/outline'
import dynamic from 'next/dynamic'

const ModelViewer = dynamic(() => import('./ModelViewer'), {
  ssr: false,
  loading: () => (
    <div className="flex h-96 items-center justify-center">
      <div className="text-center">
        <div className="mx-auto h-12 w-12 animate-spin rounded-full border-4 border-gray-300 border-t-blue-600"></div>
        <p className="mt-4 text-sm text-gray-600">3D 뷰어 로딩 중...</p>
      </div>
    </div>
  )
})

interface FilePreviewModalProps {
  isOpen: boolean
  onClose: () => void
  fileUrl: string
  fileName: string
  fileType?: string
}

export default function FilePreviewModal({
  isOpen,
  onClose,
  fileUrl,
  fileName,
  fileType
}: FilePreviewModalProps) {
  const handleDownload = () => {
    window.open(fileUrl, '_blank')
  }

  const isImage = fileType?.startsWith('image/') ||
    fileName.match(/\.(jpg|jpeg|png|gif|webp)$/i)

  const isPDF = fileType === 'application/pdf' ||
    fileName.endsWith('.pdf')

  const is3DModel = fileName.match(/\.(stl|obj|step|stp)$/i)

  return (
    <Transition appear show={isOpen} as={Fragment}>
      <Dialog as="div" className="relative z-50" onClose={onClose}>
        <Transition.Child
          as={Fragment}
          enter="ease-out duration-300"
          enterFrom="opacity-0"
          enterTo="opacity-100"
          leave="ease-in duration-200"
          leaveFrom="opacity-100"
          leaveTo="opacity-0"
        >
          <div className="fixed inset-0 bg-black bg-opacity-75" />
        </Transition.Child>

        <div className="fixed inset-0 overflow-y-auto">
          <div className="flex min-h-full items-center justify-center p-4">
            <Transition.Child
              as={Fragment}
              enter="ease-out duration-300"
              enterFrom="opacity-0 scale-95"
              enterTo="opacity-100 scale-100"
              leave="ease-in duration-200"
              leaveFrom="opacity-100 scale-100"
              leaveTo="opacity-0 scale-95"
            >
              <Dialog.Panel className="w-full max-w-5xl transform overflow-hidden rounded-lg bg-white shadow-xl transition-all">
                {/* Header */}
                <div className="flex items-center justify-between border-b border-gray-200 bg-gray-50 px-6 py-4">
                  <Dialog.Title className="text-lg font-semibold text-gray-900">
                    {fileName}
                  </Dialog.Title>
                  <div className="flex items-center space-x-2">
                    <button
                      onClick={handleDownload}
                      className="rounded-md p-2 text-gray-500 hover:bg-gray-100 hover:text-gray-700"
                      title="다운로드"
                    >
                      <ArrowDownTrayIcon className="h-5 w-5" />
                    </button>
                    <button
                      onClick={onClose}
                      className="rounded-md p-2 text-gray-500 hover:bg-gray-100 hover:text-gray-700"
                    >
                      <XMarkIcon className="h-6 w-6" />
                    </button>
                  </div>
                </div>

                {/* Content */}
                <div className="p-6">
                  {isImage && (
                    <div className="flex items-center justify-center bg-gray-100 rounded-lg">
                      <img
                        src={fileUrl}
                        alt={fileName}
                        className="max-h-[70vh] max-w-full object-contain"
                      />
                    </div>
                  )}

                  {isPDF && (
                    <div className="h-[70vh]">
                      <iframe
                        src={fileUrl}
                        className="h-full w-full rounded-lg border border-gray-300"
                        title={fileName}
                      />
                    </div>
                  )}

                  {is3DModel && (
                    <Suspense fallback={
                      <div className="flex h-96 items-center justify-center">
                        <div className="text-center">
                          <div className="mx-auto h-12 w-12 animate-spin rounded-full border-4 border-gray-300 border-t-blue-600"></div>
                          <p className="mt-4 text-sm text-gray-600">3D 모델 로딩 중...</p>
                        </div>
                      </div>
                    }>
                      <ModelViewer fileUrl={fileUrl} fileName={fileName} />
                    </Suspense>
                  )}

                  {!isImage && !isPDF && !is3DModel && (
                    <div className="flex h-96 items-center justify-center rounded-lg border-2 border-dashed border-gray-300 bg-gray-50">
                      <div className="text-center">
                        <svg
                          className="mx-auto h-12 w-12 text-gray-400"
                          fill="none"
                          stroke="currentColor"
                          viewBox="0 0 24 24"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={2}
                            d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
                          />
                        </svg>
                        <p className="mt-2 text-sm text-gray-600">미리보기 불가</p>
                        <p className="mt-1 text-xs text-gray-500">
                          {fileName}
                        </p>
                        <button
                          onClick={handleDownload}
                          className="mt-4 rounded-md bg-blue-600 px-4 py-2 text-sm text-white hover:bg-blue-700"
                        >
                          파일 다운로드
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </Dialog.Panel>
            </Transition.Child>
          </div>
        </div>
      </Dialog>
    </Transition>
  )
}
