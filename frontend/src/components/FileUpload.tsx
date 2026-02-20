"use client";

import React, { useState, useRef } from 'react';

interface FileUploadProps {
  onUpload: (file: File | File[]) => Promise<void>;
  accept?: string;
  maxSize?: number; // MB
  multiple?: boolean;
  maxFiles?: number;
  showPreview?: boolean;
  label?: string;
}

export default function FileUpload({
  onUpload,
  accept = "*/*",
  maxSize = 50,
  multiple = false,
  maxFiles = 1,
  showPreview = true,
  label = "파일 선택"
}: FileUploadProps) {
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [previews, setPreviews] = useState<string[]>([]);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [uploadProgress, setUploadProgress] = useState<number>(0);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = event.target.files;
    if (!files || files.length === 0) return;

    setError(null);

    // 파일 개수 체크
    if (multiple && files.length > maxFiles) {
      setError(`최대 ${maxFiles}개의 파일만 업로드할 수 있습니다.`);
      return;
    }

    const fileArray = Array.from(files);

    // 파일 크기 체크
    for (const file of fileArray) {
      if (file.size > maxSize * 1024 * 1024) {
        setError(`파일 크기는 ${maxSize}MB를 초과할 수 없습니다.`);
        return;
      }
    }

    setSelectedFiles(fileArray);

    // 이미지 미리보기 생성
    if (showPreview && accept.includes('image')) {
      const previewUrls: string[] = [];
      fileArray.forEach(file => {
        if (file.type.startsWith('image/')) {
          const reader = new FileReader();
          reader.onloadend = () => {
            previewUrls.push(reader.result as string);
            if (previewUrls.length === fileArray.length) {
              setPreviews(previewUrls);
            }
          };
          reader.readAsDataURL(file);
        }
      });
    }
  };

  const handleUpload = async () => {
    if (selectedFiles.length === 0) {
      setError("파일을 선택해주세요.");
      return;
    }

    setUploading(true);
    setError(null);
    setUploadProgress(0);

    try {
      // 진행률 시뮬레이션 (실제 진행률을 받으려면 axios 등 사용 필요)
      const progressInterval = setInterval(() => {
        setUploadProgress(prev => {
          if (prev >= 90) {
            clearInterval(progressInterval);
            return 90;
          }
          return prev + 10;
        });
      }, 200);

      if (multiple) {
        await onUpload(selectedFiles);
      } else {
        await onUpload(selectedFiles[0]);
      }

      clearInterval(progressInterval);
      setUploadProgress(100);

      // 업로드 완료 후 초기화
      setTimeout(() => {
        setSelectedFiles([]);
        setPreviews([]);
        setUploadProgress(0);
        if (fileInputRef.current) {
          fileInputRef.current.value = '';
        }
      }, 1000);

    } catch (err: any) {
      console.error('Upload error:', err);
      setError(err.message || "파일 업로드에 실패했습니다.");
      setUploadProgress(0);
    } finally {
      setUploading(false);
    }
  };

  const handleRemoveFile = (index: number) => {
    const newFiles = selectedFiles.filter((_, i) => i !== index);
    const newPreviews = previews.filter((_, i) => i !== index);
    setSelectedFiles(newFiles);
    setPreviews(newPreviews);
  };

  return (
    <div className="file-upload-container">
      {/* 파일 선택 버튼 */}
      <div className="flex items-center gap-2 mb-3">
        <input
          ref={fileInputRef}
          type="file"
          accept={accept}
          multiple={multiple}
          onChange={handleFileSelect}
          className="hidden"
          id="file-input"
        />
        <label
          htmlFor="file-input"
          className="px-4 py-2 bg-gray-200 text-gray-700 rounded cursor-pointer hover:bg-gray-300 transition"
        >
          {label}
        </label>
        {selectedFiles.length > 0 && (
          <button
            onClick={handleUpload}
            disabled={uploading}
            className={`px-4 py-2 rounded transition ${
              uploading
                ? 'bg-gray-400 cursor-not-allowed'
                : 'bg-blue-600 text-white hover:bg-blue-700'
            }`}
          >
            {uploading ? '업로드 중...' : '업로드'}
          </button>
        )}
      </div>

      {/* 에러 메시지 */}
      {error && (
        <div className="mb-3 p-3 bg-red-100 border border-red-400 text-red-700 rounded">
          {error}
        </div>
      )}

      {/* 업로드 진행률 */}
      {uploading && (
        <div className="mb-3">
          <div className="w-full bg-gray-200 rounded-full h-2">
            <div
              className="bg-blue-600 h-2 rounded-full transition-all duration-300"
              style={{ width: `${uploadProgress}%` }}
            ></div>
          </div>
          <p className="text-sm text-gray-600 mt-1">{uploadProgress}%</p>
        </div>
      )}

      {/* 선택된 파일 목록 */}
      {selectedFiles.length > 0 && (
        <div className="space-y-2">
          {selectedFiles.map((file, index) => (
            <div
              key={index}
              className="flex items-center justify-between p-3 bg-gray-50 rounded border border-gray-200"
            >
              <div className="flex items-center gap-3">
                {previews[index] && (
                  <img
                    src={previews[index]}
                    alt={file.name}
                    className="w-16 h-16 object-cover rounded"
                  />
                )}
                <div>
                  <p className="font-medium text-sm">{file.name}</p>
                  <p className="text-xs text-gray-500">
                    {(file.size / 1024 / 1024).toFixed(2)} MB
                  </p>
                </div>
              </div>
              <button
                onClick={() => handleRemoveFile(index)}
                className="text-red-600 hover:text-red-800"
                disabled={uploading}
              >
                삭제
              </button>
            </div>
          ))}
        </div>
      )}

      {/* 안내 텍스트 */}
      {selectedFiles.length === 0 && (
        <p className="text-sm text-gray-500">
          {accept === 'image/*' && '이미지 파일을 선택해주세요'}
          {accept.includes('.pdf') && 'PDF 파일을 선택해주세요'}
          {accept.includes('.stl') && '3D 모델 파일을 선택해주세요'}
          {' '}(최대 {maxSize}MB
          {multiple && `, ${maxFiles}개까지`})
        </p>
      )}
    </div>
  );
}
