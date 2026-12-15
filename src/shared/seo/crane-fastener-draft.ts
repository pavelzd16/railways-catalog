export const craneFastenerCategorySlug = 'kreplenie-kranovyh-relsov'
export const craneFastenerCategoryPath = `/catalog/${craneFastenerCategorySlug}`
export const craneFastenerDraftPath = `${craneFastenerCategoryPath}/elastichnye-krepleniya`
export const craneFastenerTitle = 'Эластичные крепления подкрановых рельсов'
export const craneFastenerDescription = 'Справочник ПроРельса по прижимам и подрельсовым прокладкам. Поиск по маркировке и подбор по профилю рельса и условиям монтажа.'
export const craneFastenerNativeSlug = 'elastichnye-krepleniya-podkranovyh-relsov'
export const craneFastenerNativePath = `/catalog/${craneFastenerNativeSlug}`

/** Title и Description раздела эластичных креплений и его подразделов — тексты из SEO-проверки 15.12.2026. Ключ — slug подраздела, '' — сам раздел. */
export const craneFastenerSectionMeta: Record<string, [string, string]> = {
  '': ['Эластичные крепления подкрановых рельсов: прижимы и прокладки Gantrex, Gantrail, BEKET | ПроРельс', 'Прижимы и подрельсовые прокладки для крановых рельсов КР, A, QU, CR. Подбор по профилю рельса и маркировке, 527 позиций. Поставка по России.'],
  'privarnye-prizhimy': ['Приварные прижимы для крановых рельсов Gantrex, Gantrail, BEKET: купить | ПроРельс', 'Приварные прижимы для подкрановых рельсов: Gantrex, Gantrail, BEKET, Bemo. Подбор по профилю рельса и наличию прокладки, расчёт партии под проект.'],
  'boltovye-prizhimy': ['Болтовые прижимы для крановых рельсов Gantrex, BEKET, Gantrail: купить | ПроРельс', 'Болтовые прижимы для крепления подкрановых рельсов к балке: Gantrex, BEKET, Gantrail. Подбор по рельсу и условиям монтажа, поставка по России.'],
  'podrelsovye-prokladki': ['Подрельсовые прокладки для крановых рельсов Gantrex, BEKET: купить | ПроРельс', 'Эластичные подрельсовые прокладки под крановые рельсы: Gantrex, BEKET, Gantrail. Подбор по ширине подошвы рельса, расчёт количества под пролёт.'],
}
