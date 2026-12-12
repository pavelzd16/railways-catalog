// Ссылка сохраняется и при недоступности API. Цены загружаются из карточки товара.
export const productLinks: Record<string, string> = {
  '0001': '/catalog/relsovoe-skreplenie-zhbr-ars/podkladka-zhbrm/product/podkladka-zhbrm',
  '0002': '/catalog/zhd-podkladki/podkladki-razdelnogo-skrepleniya/product/podkladka-kb-50-tm0002',
  '0008': '/catalog/zhd-krepezh/zheleznodorozhnye-putevye-shurupy/product/shurup-putevoj-24h195-tsp54',
  '0009':
    '/catalog/prokladki-amortizatsionnye-zhd-rels/rezinovye-prokladki-dlya-zhd-rels/product/prokladka-rezinovaya-tsp-204',
  '0010': '/catalog/zhd-krepezh/zheleznodorozhnye-bolty/product/bolt-klemmnyj-m22h75',
  '0015': '/catalog/zhd-krepezh/gajki-dlya-boltov-relsovykh-stykov/product/gajka-m22',
  '0016': '/catalog/relsovoe-skreplenie-zhbr-ars/skreplenie-zhbr/product/skoba-prizhimnaya-cp-369-103-tm0016',
  '0019': '/catalog/relsovoe-skreplenie-zhbr-ars/skreplenie-ars/product/klemma-ars-4',
  '0020': '/catalog/zheleznodorozhnye-relsy/magistralnye-relsy/product/relsy-zheleznodorozhnye-r-50',
  '0021': '/catalog/zhd-podkladki/podkladki-razdelnogo-skrepleniya/product/podkladka-kb-65-tm0021',
  '0023': '/catalog/izolyatsiya-rels/vtulka-izoliruyushchaya-tsp-142/product/vtulka-izoliruyushhaya-tsp-142',
  '0028': '/catalog/zhd-krepezh/zheleznodorozhnye-putevye-shurupy/product/shurup-putevoj-m24h170',
  '0033': '/catalog/zhd-krepezh/zheleznodorozhnye-bolty/product/bolt-zakladnoj-m22h175',
  '0038': '/catalog/relsovoe-skreplenie-zhbr-ars/skreplenie-zhbr/product/skoba-upornaya-tsp-369-101',
  '0039': '/catalog/zheleznodorozhnye-relsy/magistralnye-relsy/product/relsy-zheleznodorozhnye-r-65',
  '0040': '/catalog/zhd-podkladki/podkladki-razdelnogo-skrepleniya/product/podkladka-kd-50-tm0040',
  '0046':
    '/catalog/prokladki-amortizatsionnye-zhd-rels/rezinovye-prokladki-dlya-zhd-rels/product/prokladka-podrelsovaya-tsp-143',
  '0049': '/catalog/relsovoe-skreplenie-zhbr-ars/skreplenie-ars/product/monoregulyator-ars-04-04-007-tm0049',
  '0050': '/catalog/zhd-krepezh/klemma-pk/product/klemma-pk',
  '0053': '/catalog/zhd-podkladki/podkladki-razdelnogo-skrepleniya/product/podkladka-kd-65-tm0053',
  '0061': '/catalog/relsovoe-skreplenie-zhbr-ars/skreplenie-ars/product/podklemmnik-ars-4',
  '0062':
    '/catalog/relsovoe-skreplenie-zhbr-ars/ugolok-izoliruyushchij-ars-4/product/ugolok-izoliruyushhij-ars-4',
  '0065':
    '/catalog/prokladki-amortizatsionnye-zhd-rels/rezinovye-prokladki-dlya-zhd-rels/product/prokladka-podkladochnaya-tsp-328-kb-65',
  '0230': '/catalog/relsovoe-skreplenie-zhbr-ars/skreplenie-zhbr/product/komplekt-skrepleniya-zhbr-65-tm0230',
  '0231':
    '/catalog/prokladki-amortizatsionnye-zhd-rels/rezinovye-prokladki-dlya-zhd-rels/product/prokladka-cp-638-538-tm0231',
  '0390':
    '/catalog/prokladki-amortizatsionnye-zhd-rels/rezinovye-prokladki-dlya-zhd-rels/product/prokladka-nashpalnaya-cp-361-dlya-skrepleniya-kd-65',
  '0433':
    '/catalog/prokladki-amortizatsionnye-zhd-rels/rezinovye-prokladki-dlya-zhd-rels/product/prokladka-podrelsovaya-cp-363-dlya-skrepleniya-kd-65',
  '0756':
    '/catalog/relsovoe-skreplenie-zhbr-ars/komplekty-skreplenij/product/komplekt-skrepleniya-kb-65-na-uzel',
  '0757':
    '/catalog/relsovoe-skreplenie-zhbr-ars/komplekty-skreplenij/product/komplekt-skrepleniya-ars-4-na-uzel',
  '0758':
    '/catalog/relsovoe-skreplenie-zhbr-ars/komplekty-skreplenij/product/komplekt-skrepleniya-zhbr-65sh-na-uzel',
  '0759':
    '/catalog/relsovoe-skreplenie-zhbr-ars/komplekty-skreplenij/product/komplekt-skrepleniya-zhbr-65psh-na-uzel',
  '0760':
    '/catalog/relsovoe-skreplenie-zhbr-ars/komplekty-skreplenij/product/komplekt-skrepleniya-zhbr-65pshm-na-uzel',
  '0812': '/catalog/zhd-krepezh/zheleznodorozhnye-shajby/product/shajba-skoba-ploskaya-cp-138',
  '0888': '/catalog/relsovoe-skreplenie-zhbr-ars/skreplenie-zhbr/product/klemma-pruzhinnaya-zhbr-cp369-102',
  '0889':
    '/catalog/relsovoe-skreplenie-zhbr-ars/komplekty-skreplenij/product/komplekt-skreplenij-kb-50-na-shpalu',
  '0890':
    '/catalog/relsovoe-skreplenie-zhbr-ars/komplekty-skreplenij/product/komplekt-skreplenij-kb-65-na-shpalu',
  '0934': '/catalog/relsovoe-skreplenie-zhbr-ars/skreplenie-ars/product/anker-ars-04-04-005-03',
  '0936': '/catalog/relsovoe-skreplenie-zhbr-ars/skreplenie-zhbr/product/skoba-upornaya-stalnaya-tsp-369-301',
  '0940': '/catalog/relsovoe-skreplenie-zhbr-ars/product/vstavka-napravlyayushchaya-vp-920-1280',
  '0958': '/catalog/zhd-krepezh/zheleznodorozhnye-shajby/product/shajba-dvuhvitkovaya-m25',
}
