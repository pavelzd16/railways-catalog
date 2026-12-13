import { Link } from 'react-router'
import { FiArrowRight } from 'react-icons/fi'
import { Breadcrumbs } from '@/shared/ui/Breadcrumbs'
import { Layout } from '@/widgets/Layout'
import { WarehouseGallery } from '@/widgets/warehouse-gallery/WarehouseGallery'
import { GALLERY_PHOTOS } from '@/widgets/warehouse-gallery/photos'

const photos = ['16', '17', '13', '18'].flatMap(id =>
  GALLERY_PHOTOS.filter(photo => photo.src === `/photo/warehouse/${id}.jpg`),
)

export function SuppliesPage() {
  return (
    <Layout>
      <div className="container mx-auto px-6 py-10 xl:px-8">
        <Breadcrumbs items={[
          { label: 'Главная', href: '/' },
          { label: 'О компании', href: '/about' },
          { label: 'Наши поставки' },
        ]} />
        <header className="mb-10 rounded-xl bg-[#151d25] bg-[url('/price-mark.svg')] bg-size-[auto_5rem] bg-right-bottom bg-no-repeat p-6 text-white md:bg-size-[auto_125%] md:p-9">
          <h1 className="text-3xl font-bold tracking-tight sm:text-4xl lg:text-5xl">Наши поставки</h1>
          <p className="mt-4 max-w-xl text-base leading-relaxed text-slate-200 md:w-2/3 md:text-lg">
            Отгружаем рельсы, шпалы и скрепления со складов в Зеленодольске и Екатеринбурге.
            Доставляем материалы на объект по железной дороге и автотранспортом.
          </p>
          <Link to="/delivery" className="mt-5 inline-flex min-h-11 items-center gap-2 font-semibold text-[#ff914d] hover:underline">
            Условия доставки <FiArrowRight aria-hidden="true" />
          </Link>
        </header>
        <WarehouseGallery title="Фотографии отгрузок" photos={photos} />
      </div>
    </Layout>
  )
}
