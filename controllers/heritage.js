const heritageSites = [
  {
    name: "Taj Mahal",
    country: "Agra, India",
    category: "Architecture & History",
    year: "1632–1648",
    image:
      "https://upload.wikimedia.org/wikipedia/commons/thumb/7/74/Taj_Mahal%2C_Agra%2C_India_edit2.jpg/1280px-Taj_Mahal%2C_Agra%2C_India_edit2.jpg",
    description:
      "Built by Mughal Emperor Shah Jahan in memory of his wife Mumtaz Mahal, the Taj Mahal is a celebrated example of Mughal architecture. Its white marble, symmetrical design, gardens, and detailed stone inlay make it one of the world's best-known monuments.",
    fact: "The Taj Mahal became a UNESCO World Heritage Site in 1983.",
    source: "https://whc.unesco.org/en/list/252/",
  },
  {
    name: "Boudhanath Stupa",
    country: "Kathmandu, Nepal",
    category: "Spiritual Heritage",
    year: "Historic Buddhist monument",
    image:
      "https://www.alphonsostories.com/AlphonSoStoriesImages/BlogImage/Banner-big60ac8ca96d259.jpg",
    description:
      "Boudhanath is one of Nepal's most important Buddhist sites. Its enormous white dome, golden tower, and colorful prayer flags make it a remarkable landmark. Visitors and worshippers walk around the stupa as part of a traditional practice.",
    fact: "Boudhanath is one of the seven monument zones of the Kathmandu Valley UNESCO World Heritage property.",
    source: "https://whc.unesco.org/en/list/121/",
  },
  {
    name: "Sigiriya Rock Fortress",
    country: "Central Province, Sri Lanka",
    category: "Ancient Architecture",
    year: "5th century CE",
    image: "https://sollankaholidays.com/images/places/sigiriya.jpeg",
    description:
      "Rising dramatically above the surrounding greenery, Sigiriya is an ancient rock fortress known for its gardens, historic remains, and impressive setting. It is one of Sri Lanka's most recognized heritage landmarks.",
    fact: "The Ancient City of Sigiriya was inscribed on the UNESCO World Heritage List in 1982.",
    source: "https://whc.unesco.org/en/list/202/",
  },
  {
    name: "Lahore Fort",
    country: "Lahore, Pakistan",
    category: "Mughal Heritage",
    year: "Historic Mughal complex",
    image:
      "https://upload.wikimedia.org/wikipedia/commons/7/74/Alamgiri_Gate_-_Lahore_Fort_entrance_with_Pakistani_Flag.jpg",
    description:
      "Lahore Fort is a historic complex containing palaces, gates, and decorative architectural details from different periods. Together with the Shalimar Gardens, it represents an important expression of Mughal art and architecture.",
    fact: "Lahore Fort and Shalimar Gardens were inscribed together as a UNESCO World Heritage Site in 1981.",
    source: "https://whc.unesco.org/en/list/171/",
  },
];

module.exports.index = (req, res) => {
  res.render("heritage/index", { heritageSites });
};
