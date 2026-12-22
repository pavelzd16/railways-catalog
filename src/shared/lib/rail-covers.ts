// Привязка к первой фотографии проверенной карточки. Если редактор сменит
// главное фото в каталоге, его выбор автоматически получит приоритет.
const original: Record<string, string> = {
  'TM-0806': '/uploads/a5fd9614-2e24-4c9b-b909-5d5105cb826f.png',
  'TM-0871': '/uploads/5960c03e-ecc8-4bbd-876d-8b516b3bcedd.png',
  'TM-0057': '/uploads/ee8d1a53-dae8-4fc6-bfcc-5e0471b895fb.jpg',
  'TM-0067': '/uploads/05d3a9ad-ae1d-4ecd-9b21-bdefc2fd6105.jpg',
  'TM-0512': '/uploads/7537db35-910e-4136-baee-024b49b878e5.jpg',
  'TM-0792': '/uploads/143c091e-8229-4fcf-9b53-a32538a4dbce.png',
  'TM-0793': '/uploads/e433134b-26e4-4aee-b5d3-94928c67ebfd.png',
  'TM-0794': '/uploads/5b2bcf21-5254-498c-82f6-668fdf4061c9.png',
  'TM-0795': '/uploads/75718dd8-dce1-4cc7-8e66-97448b358bde.png',
  'TM-0796': '/uploads/ef7d6af6-4c61-425b-8dfd-bf55c9da9e1d.png',
  'TM-0797': '/uploads/98561c19-fda7-4bcd-a385-724a2ae60e25.png',
  'TM-0798': '/uploads/71192797-0ab8-4b32-b01d-28e4397d84ea.png',
  'TM-0799': '/uploads/5ae6e072-173b-4e7d-94c5-81d473c09e79.png',
  'TM-0800': '/uploads/001f4ae3-5579-4062-ae5a-4c5396ffb430.png',
  'TM-0801': '/uploads/d99db3d1-0d8b-460b-a6c3-5bea49e3b116.png',
  'TM-0802': '/uploads/1a43057e-def1-4d51-aae3-ea127238a643.png',
  'TM-0803': '/uploads/37091928-1b3b-4a78-8c19-b521a47f4c0e.png',
  'TM-0807': '/uploads/460eba29-8773-46d4-a5d2-75c5477d57c6.jpg',
  'TM-0809': '/uploads/76133734-4e3d-45f3-894d-c46741410290.jpg',
  'TM-0018': '/uploads/4c63c851-777e-43ee-8662-e4e198927ab2.jpg',
  'TM-0020': '/uploads/4b386c2f-fb86-4f08-85a5-f42a65b04e1d.jpg',
  'TM-0037': '/uploads/2fa8698d-5d46-4ac0-988d-bbafce668282.png',
  'TM-0039': '/uploads/d49dffdb-8108-4534-94a7-470a9d6c6a85.jpg',
  'TM-0051': '/uploads/5c37232f-85fb-45ce-bdcf-53a485053f20.jpg',
  'TM-0063': '/uploads/66b7e5ec-de87-4b97-82af-0694606d72e1.jpg',
  'TM-0071': '/uploads/09a1f041-e3c0-498d-a436-b0c9d7009c38.png',
  'TM-0081': '/uploads/06a12a05-c725-48c9-bd33-3b6333b216af.png',
  'TM-0084': '/uploads/0c828f07-5be5-4a23-9d81-1c2414b8aabd.png',
  'TM-0088': '/uploads/78c27fa2-ac90-4a82-a2ca-3569bcf67360.png',
  'TM-0106': '/uploads/b92aff68-aa26-44d6-b87b-86bea790aa89.png',
  'TM-0127': '/uploads/919db662-d711-4e2e-b800-23dc9a131ed4.png',
  'TM-0128': '/uploads/2f424aaa-dea1-447d-b421-0bbb6f3c4ed9.png',
  'TM-0129': '/uploads/95680030-3bc8-47a3-b00f-6b709151c43f.jpg',
  'TM-0130': '/uploads/746ca847-18e6-494f-81cd-4d80904e7788.png',
  'TM-0131': '/uploads/b19c7c68-06cf-4092-99a9-aa7c56728848.png',
  'TM-0132': '/uploads/ee6958cd-53d5-45f8-906b-d13368fa6f00.png',
  'TM-0511': '/uploads/9108b7fd-f570-4b43-b5fe-3e574f1a6c9b.jpg',
  'TM-0742': '/uploads/ebc877e2-93e2-41a3-b0e2-daa9f1d1500b.webp',
  'TM-0743': '/uploads/1faafb7b-df2a-4729-8e41-2fe2c340e51a.webp',
  'TM-0744': '/uploads/11c6b1cc-262a-4245-8648-67e1f4e86d2a.webp',
  'TM-0745': '/uploads/fe6831d8-e5f9-4e9e-91c2-8e39ccba80ad.webp',
  'TM-0751': '/uploads/630cad46-8de0-4129-b85f-277ea6e7ccf4.png',
  'TM-0777': '/uploads/a691d445-2c36-4220-9333-37e427060c7f.webp',
  'TM-0778': '/uploads/a459b4cd-096b-4717-bb49-f9526363d85d.webp',
  'TM-0779': '/uploads/ab039ece-13bb-42ee-b00c-ac4d7e8b6d41.webp',
  'TM-0780': '/uploads/c29a3ec0-c166-446d-8948-9ba6d3d2f184.webp',
  'TM-0746': '/uploads/eb96d5dc-c0ce-4778-8c1a-769b26850827.webp',
  'TM-0853': '/uploads/c282643f-cd83-4609-a910-f963a28f953d.jpg',
  'TM-0854': '/uploads/7f29de82-331b-4a0c-962c-416d0344b826.jpg',
  'TM-0928': '/uploads/eacfa67b-d371-4bce-8124-00d604c6b01d.webp',
  'TM-0933': '/uploads/d9c68470-99be-4054-89df-ebb6224dff25.jpg',
  'TM-0930': '/uploads/12b4faf9-0649-4503-81d6-b0409296ac6c.jpg',
  'TM-0929': '/uploads/4703cac0-f62c-43a7-a10c-3d35d622b16e.webp',
}

type Photos = { sku: string; images: string[] }

export function railCover({ sku, images }: Photos, small = false) {
  if (!images[0] || original[sku] !== images[0]) return
  return '/rail-covers/' + (small ? 'small/' : '') + sku + '.webp'
}

export function rt62Profile(product: Photos) {
  const { sku } = product
  if ((sku === 'TM-0853' || sku === 'TM-0854') && railCover(product)) return sku
}

export function storefrontImages(product: Photos) {
  const cover = railCover(product)
  if (!cover) return product.images
  const extra = product.sku === 'TM-0746' ? ['2-profile', '3-assembly', '4-section']
    : product.sku === 'TM-0933' ? ['2-end', '3-track', '4-joint']
    : rt62Profile(product) ? ['2-profile', '3-separated', '4-section'] : []
  return [cover, ...extra.map(view => '/rail-covers/' + product.sku + '-' + view + '.webp'), ...product.images]
}
