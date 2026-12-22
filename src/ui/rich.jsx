import React from 'react'

// Convierte **así** en negrita, dentro de los textos de src/data.
export const rich = (text) =>
  text.split('**').map((part, i) => (i % 2 ? <strong key={i}>{part}</strong> : part))
