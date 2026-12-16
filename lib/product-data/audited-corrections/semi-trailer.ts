import { allProducts } from '@/data/products'

// 7 款新上架产品的审核内容统一从源数据文件派生，防止双处漂移
const sourceCorrection = (id: string) => {
  const product = allProducts.find((item) => item.id === id)!
  return {
    specifications: product.specifications,
    image: product.image,
    bannerImage: product.bannerImage,
    galleryImages: product.galleryImages,
  }
}

const corrections = {
  "sinotruck-fuel-tanker-trailer-truck": {
    "specifications": {
      "Vehicle type": "Fuel tanker semi-trailer"
    },
    "image": "/images/products/6-Fuel-Tanker-Trailer-6.jpg",
    "galleryImages": [
      "/images/products/6-Fuel-Tanker-Trailer-6.jpg",
      "/images/products/6-Fuel-Tanker-Trailer-5.jpg",
      "/images/products/6-Fuel-Tanker-Trailer-3.jpg",
      "/images/products/6-Fuel-Tanker-Trailer-4.jpg",
      "/images/products/6-Fuel-Tanker-Trailer-2.jpg",
      "/images/products/6-Fuel-Tanker-Trailer-7.jpg"
    ]
  },
  "sinotruck-fence-semi-trailer-truck": {
    "specifications": {
      "Vehicle type": "Fence semi-trailer"
    },
    "image": "/images/products/5-Fence-Semi-Trailer-6-1.jpg",
    "galleryImages": [
      "/images/products/5-Fence-Semi-Trailer-6-1.jpg",
      "/images/products/5-Fence-Semi-Trailer-4.jpg",
      "/images/products/5-Fence-Semi-Trailer-7.jpg",
      "/images/products/5-Fence-Semi-Trailer-3.jpg",
      "/images/products/5-Fence-Semi-Trailer-2.jpg",
      "/images/products/5-Fence-Semi-Trailer-5-1.jpg"
    ]
  },
  "sinotruck-sidewall-semi-trailer-truck": {
    "specifications": {
      "Overall dimensions": "12500x2500x2200mm",
      "Gross vehicle mass": "Max.70 tons",
      "Axle": "FUWA 3 Axle",
      "King pin": "2.0 or 3.5 Inch Bolts Type or Welding Type",
      "Landing gear": "Standard 28Ton",
      "Vehicle type": "Sidewall semi-trailer",
      "Payload capacity": "60Ton",
      "Main beam": "High Strength T700 Steel. Upper Plate Thickness is 14mm, Down Plate Thickness is 16mm, Middle Plate Thickness is 8mm.",
      "Side beam": "16#Channel Steel",
      "Platform": "3mm Diamond Plate",
      "Suspension": "Mechanical Suspension, Thickening",
      "Leaf spring": "Heavy Duty Standard Leaf Spring 90(W)mm×13(Thickness)mm×10(Layer)",
      "Tyre": "12R22.5 *12 Pieces",
      "Braking": "24V, 7 Pin Socket, One Set 7-Core Standard Cable (Rear and Tail Combination Lights, Side Marker Lights, License Plate Lights, Brake Lights)"
    },
    "image": "/images/products/4-Sidewall-Semi-Trailer-6.jpg",
    "galleryImages": [
      "/images/products/4-Sidewall-Semi-Trailer-6.jpg",
      "/images/products/4-Sidewall-Semi-Trailer-5.jpg",
      "/images/products/4-Sidewall-Semi-Trailer-7.jpg",
      "/images/products/4-Sidewall-Semi-Trailer-3.jpg",
      "/images/products/4-Sidewall-Semi-Trailer-2.jpg",
      "/images/products/4-Sidewall-Semi-Trailer-4.jpg"
    ]
  },
  "sinotruck-flatbed-semi-trailer-truck": {
    "specifications": {
      "Overall dimensions": "11700*2500*3800m",
      "Gross vehicle mass": "Max.80 tons",
      "Axle": "4 axles 16tons BPW or FUWA",
      "King pin": "2.0 or 3.5 inch",
      "Landing gear": "JOST brand 28tons with two speeds",
      "Payload capacity": "Max.80T capacity",
      "Lifting system": "HYVA brand oil cylinder 202 model",
      "Main beam": "Q345B carbon steel, ‘H” type",
      "Frame": "Upper and lower plate is 16mm and 18mm, Double middle is 10+10 mm. Height is 500 mm",
      "Body plate thickness": "Bottom plate:8mm Side plate:6mm",
      "Suspension": "Mechanical suspension reinforced type",
      "Leaf spring": "90mm(W)*16mm(T)*10 Layer",
      "Tyre": "12R22.5, 315/80R22.5",
      "Vehicle type": "Flatbed semi-trailer"
    },
    "image": "/images/products/2-Flatbed-Semi-Trailer-4.jpg",
    "galleryImages": [
      "/images/products/2-Flatbed-Semi-Trailer-4.jpg",
      "/images/products/2-Flatbed-Semi-Trailer-5.jpg",
      "/images/products/2-Flatbed-Semi-Trailer-6.jpg",
      "/images/products/2-Flatbed-Semi-Trailer-7.jpg",
      "/images/products/2-Flatbed-Semi-Trailer-8.jpg",
      "/images/products/2-Flatbed-Semi-Trailer-2.jpg"
    ]
  },
  "sinotruck-low-bed-semi-trailer-truck": {
    "specifications": {
      "Overall dimensions": "13000x3000x1700mm",
      "Gross vehicle mass": "Max.70 tons",
      "Axle": "3X13Ton,ZYbrand optional FUWA brand one hundred fifty thousand Kilometers no need maintenance",
      "King pin": "2″and3.5″ removable Kingpin",
      "Landing gear": "28ton",
      "Platform": "4mm",
      "Main beam": "“H”main beam design,345B carbon steel, the height of the beam is 500mm, upper plate is 16mm,down plate is 18mm,middle plate is 10mm.",
      "Wheelbase": "7,650mm+1,310mm+1,310mm",
      "Tyre": "1100R20,12pcs Taitong brand",
      "Suspension": "Common Mechanical Suspension",
      "Leaf spring": "10/10/10 leaf spring with 90mm(W)*13mm(thickness)",
      "Braking": "6 units T30/30 spring brake chambers",
      "Vehicle type": "Low-bed semi-trailer"
    },
    "image": "/images/products/3-Low-Bed-Semi-Trailer-3.jpg",
    "galleryImages": [
      "/images/products/3-Low-Bed-Semi-Trailer-3.jpg",
      "/images/products/3-Low-Bed-Semi-Trailer-2.jpg",
      "/images/products/3-Low-Bed-Semi-Trailer-4.jpg",
      "/images/products/3-Low-Bed-Semi-Trailer-5.jpg",
      "/images/products/3-Low-Bed-Semi-Trailer-6.jpg",
      "/images/products/3-Low-Bed-Semi-Trailer-7.jpg"
    ]
  },
  "sinotruck-skeletal-container-semi-trailer": sourceCorrection('sinotruck-skeletal-container-semi-trailer'),
  "sinotruck-side-curtain-semi-trailer": sourceCorrection('sinotruck-side-curtain-semi-trailer'),
  "sinotruck-dry-van-semi-trailer": sourceCorrection('sinotruck-dry-van-semi-trailer'),
  "sinotruck-front-lifting-tipper-semi-trailer": sourceCorrection('sinotruck-front-lifting-tipper-semi-trailer'),
  "sinotruck-double-side-dump-semi-trailer": sourceCorrection('sinotruck-double-side-dump-semi-trailer'),
  "sinotruck-50ft-flatbed-semi-trailer": sourceCorrection('sinotruck-50ft-flatbed-semi-trailer'),
  "sinotruck-high-fence-semi-trailer": sourceCorrection('sinotruck-high-fence-semi-trailer'),
}

export default corrections
