import type { CatConfig } from './types'

export const CATS: CatConfig[] = [
  {
    id: 'orange',
    name: 'Cam Béo',
    emoji: '🐈',
    gifFile: 'cats/orange.gif',
    color: '#FF9800',
    accentColor: '#E65100',
    messages: [
      'Meow! Sen ơi đứng dậy đi lại một tí nào! 🐾',
      'Nya~ Lưng của Sen sắp cứng rồi kìa! 😸',
      'Purrr... Sen ngồi lâu quá rồi đấy! 🌿',
      'Mèo đói rồi! À không, Sen mới là người cần nghỉ! 🍵',
    ],
  },
  {
    id: 'black',
    name: 'Đen Huyền Bí',
    emoji: '🐈‍⬛',
    gifFile: 'cats/black.gif',
    color: '#5C6BC0',
    accentColor: '#283593',
    messages: [
      'Meow đen! Sen ơi nghỉ ngơi thôi nào~ 🌙',
      'Mèo đen mang may mắn, nhưng chỉ khi Sen đứng dậy! ✨',
      'Nyaa~ Sen làm việc nhiều thế, giỏi lắm nhưng nghỉ thôi! 💫',
      'Hù! Đứng dậy cho mèo đen không cắn nha! 😈',
    ],
  },
  {
    id: 'white',
    name: 'Bạch Tuyết',
    emoji: '🐱',
    gifFile: 'cats/white.gif',
    color: '#78909C',
    accentColor: '#37474F',
    messages: [
      'Miu miu~ Sen ơi mắt mờ rồi kìa! 👀',
      'Purr purr... Hãy đứng dậy và duỗi người nào! 🌸',
      'Meow tinh khiết! Sen xứng đáng được nghỉ ngơi! ☁️',
      'Uống nước rồi đứng dậy đi Sen! Mèo trắng lệnh đấy! 💧',
    ],
  },
  {
    id: 'nyan',
    name: 'Nyan Mèo',
    emoji: '😺',
    gifFile: 'cats/nyan.gif',
    color: '#E91E63',
    accentColor: '#880E4F',
    messages: [
      'Nyan nyan! Cầu vồng đang gọi Sen đứng dậy! 🌈',
      '~ Nyaaaan ~ Đi vệ sinh rồi về code tiếp nào! 🚀',
      'Pixel cat nhắn: Sen đã ngồi đủ một tiếng rồi đấy! ⭐',
      'NYAN NYAN NYAN! ĐỨNG DẬY ĐI! 🎵',
    ],
  },
  {
    id: 'grumpy',
    name: 'Grumpy Cat',
    emoji: '😾',
    gifFile: 'cats/grumpy.gif',
    color: '#795548',
    accentColor: '#3E2723',
    messages: [
      'NO. Đứng dậy. NGAY. Tôi không có thời gian. 😾',
      'Tôi chán rồi. Sen cũng nên đứng dậy. Giờ. 🙄',
      'Code mãi thế. Lưng gãy thì đừng hỏi tôi. *grumpy noise* 💢',
      'Ugh. Một tiếng nữa trôi qua. Đứng dậy. Không thương. 😤',
    ],
  },
]

export function getRandomCat(): CatConfig {
  return CATS[Math.floor(Math.random() * CATS.length)]
}

export function getCatById(id: string): CatConfig | undefined {
  return CATS.find((cat) => cat.id === id)
}
