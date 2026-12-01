export async function prepararFotoEvento(arquivo) {
  if (!arquivo?.type.startsWith('image/') || arquivo.size > 20_000_000) {
    throw new Error('Escolha uma imagem de até 20 MB.');
  }
  const endereco = URL.createObjectURL(arquivo);
  const imagem = new Image();
  try {
    await new Promise((resolve, reject) => {
      imagem.onload = resolve;
      imagem.onerror = () => reject(new Error('Não foi possível abrir a imagem.'));
      imagem.src = endereco;
    });
    const canvas = document.createElement('canvas');
    const contexto = canvas.getContext('2d');
    const maiorLado = Math.max(imagem.naturalWidth, imagem.naturalHeight);
    let jpeg = '';
    for (const tamanho of [1080, 840, 600]) {
      const escala = Math.min(1, tamanho / maiorLado);
      canvas.width = Math.max(1, Math.round(imagem.naturalWidth * escala));
      canvas.height = Math.max(1, Math.round(imagem.naturalHeight * escala));
      contexto.fillStyle = '#fff';
      contexto.fillRect(0, 0, canvas.width, canvas.height);
      contexto.drawImage(imagem, 0, 0, canvas.width, canvas.height);
      for (const qualidade of [0.84, 0.74, 0.62, 0.5]) {
        jpeg = canvas.toDataURL('image/jpeg', qualidade).split(',')[1] || '';
        if (jpeg && jpeg.length <= 200_000) return jpeg;
      }
    }
    if (!jpeg || jpeg.length > 400_000) throw new Error('Não foi possível reduzir a foto. Escolha uma imagem menor.');
    return jpeg;
  } finally {
    URL.revokeObjectURL(endereco);
  }
}
