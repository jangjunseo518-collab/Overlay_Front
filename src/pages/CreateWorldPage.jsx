import { useState } from 'react'
import { authFetch, BASE_URL } from '../utils/api'

const MAX_NAME_LENGTH = 28
const MAX_DESCRIPTION_LENGTH = 1000
const MAX_GENRE_LENGTH = 30
const MAX_IMAGE_SIZE = 5 * 1024 * 1024

function CreateWorldPage({ onSuccess, onClose }) {
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [genre, setGenre] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [coverFile, setCoverFile] = useState(null)
  const [profileFile, setProfileFile] = useState(null)
  const [coverPreview, setCoverPreview] = useState(null)
  const [profilePreview, setProfilePreview] = useState(null)

  const handleImageSelected = (e, setFile, setPreview) => {
    const file = e.target.files[0]
    if (!file) return
    if (file.size > MAX_IMAGE_SIZE) {
      alert('이미지는 5MB 이하만 올릴 수 있어요.')
      e.target.value = ''
      return
    }
    setFile(file)
    setPreview(URL.createObjectURL(file))
  }

  const uploadImage = async (worldId, endpoint, fieldName, file) => {
    const formData = new FormData()
    formData.append(fieldName, file)
    const response = await authFetch(
        `${BASE_URL}/api/worlds/${worldId}/${endpoint}`,
        { method: 'PATCH', body: formData }
    )
    return response.ok
  }


  const handleSubmit = async (e) => {
    e.preventDefault()
    if (isSubmitting) return
    if (!name.trim()) {
      alert('세계관 이름을 입력해주세요.')
      return
    }
    if (!description.trim()) {
      alert('세계관 설명을 입력해주세요.')
      return
    }
    setIsSubmitting(true)

    try {
      const response = await authFetch(`${BASE_URL}/api/worlds`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ name, description, genre }),
      })

      if (!response.ok) {
        const errorData = await response.json()
        alert(errorData.message)
        return
      }

      const created = await response.json()
      let imageFailed = false

      try {
        if (profileFile) {
          const ok = await uploadImage(created.worldId, 'profile-image', 'profileImage', profileFile)
          if (!ok) imageFailed = true
        }
        if (coverFile) {
          const ok = await uploadImage(created.worldId, 'image', 'coverImage', coverFile)
          if (!ok) imageFailed = true
        }
      } catch (uploadError) {
        console.error(uploadError)
        imageFailed = true
      }

      alert(
          imageFailed
              ? '세계관은 생성됐지만 일부 이미지 업로드에 실패했어요. 세계관 페이지에서 다시 올려주세요.'
              : '세계관이 생성되었습니다!'
      )
      onSuccess()
    } catch (error) {
      alert('오류가 발생했습니다.')
      console.error(error)
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
      <div className="min-h-screen bg-gray-100">
        <div className="mx-auto max-w-xl px-4 py-6">
          <button
              onClick={onClose}
              className="mb-4 text-sm text-gray-500 hover:text-gray-700"
          >
            ← 취소하고 돌아가기
          </button>

          <form onSubmit={handleSubmit}>
            <div className="overflow-hidden rounded-2xl bg-white shadow-sm">
              {/* 커버 이미지 */}
              <label className="relative flex h-40 w-full cursor-pointer items-center justify-center overflow-hidden bg-gray-200">
                {coverPreview ? (
                    <img src={coverPreview} alt="커버 미리보기" className="h-full w-full object-cover" />
                ) : (
                    <span className="text-sm text-gray-500">커버 이미지 추가 (선택)</span>
                )}
                <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => handleImageSelected(e, setCoverFile, setCoverPreview)}
                    className="hidden"
                />
              </label>

              <div className="px-6">
                {/* 프로필 이미지 */}
                <label className="relative z-10 -mt-10 flex h-20 w-20 cursor-pointer items-center justify-center overflow-hidden rounded-full border-4 border-white bg-gray-200">
                  {profilePreview ? (
                      <img src={profilePreview} alt="프로필 미리보기" className="h-full w-full object-cover" />
                  ) : (
                      <span className="text-center text-[10px] text-gray-500">이미지 추가</span>
                  )}
                  <input
                      type="file"
                      accept="image/*"
                      onChange={(e) => handleImageSelected(e, setProfileFile, setProfilePreview)}
                      className="hidden"
                  />
                </label>

                <div className="py-4">
                  <input
                      type="text"
                      placeholder="세계관 이름"
                      value={name}
                      onChange={(e) => {
                        if (e.target.value.length <= MAX_NAME_LENGTH) {
                          setName(e.target.value)
                        }
                      }}
                      className="w-full text-xl font-bold text-gray-800 outline-none placeholder:text-gray-400"
                  />
                  <div className="text-right text-xs text-gray-400">
                    {name.length}/{MAX_NAME_LENGTH}
                  </div>

                  <input
                      type="text"
                      placeholder="장르 (선택)"
                      value={genre}
                      onChange={(e) => {
                        if (e.target.value.length <= MAX_GENRE_LENGTH) {
                          setGenre(e.target.value)
                        }
                      }}
                      className="mt-2 w-full text-sm text-gray-500 outline-none placeholder:text-gray-400"
                  />
                  <div className="text-right text-xs text-gray-400">
                    {genre.length}/{MAX_GENRE_LENGTH}
                  </div>
                </div>
              </div>

              {/* 소개글 영역 */}
              <div className="border-t border-gray-200 px-6 py-4">
                <h2 className="mb-2 text-sm font-semibold text-gray-500">소개</h2>
                <textarea
                    placeholder="이 세계관을 소개해주세요."
                    value={description}
                    onChange={(e) => {
                      if (e.target.value.length <= MAX_DESCRIPTION_LENGTH) {
                        setDescription(e.target.value)
                      }
                    }}
                    rows={4}
                    className="w-full resize-none text-sm text-gray-700 outline-none placeholder:text-gray-400"
                />
                <div className="text-right text-xs text-gray-400">
                  {description.length}/{MAX_DESCRIPTION_LENGTH}
                </div>
              </div>
            </div>

            <button
                type="submit"
                disabled={isSubmitting}
                className="mt-4 flex w-full items-center justify-center gap-2 rounded-lg bg-blue-500 py-2 font-semibold text-white hover:bg-blue-600 disabled:opacity-50"
            >
              {isSubmitting && (
                  <span className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
              )}
              {isSubmitting ? '만드는 중...' : '만들기'}
            </button>
          </form>
        </div>
      </div>
  )
}

export default CreateWorldPage