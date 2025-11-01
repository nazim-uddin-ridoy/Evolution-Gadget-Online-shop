const bangladeshiNames = [
    'Abdul Rahman',
    'Fatima Begum',
    'Mohammad Karim',
    'Nusrat Jahan',
    'Rashid Ahmed',
    'Sultana Razia',
    'Tahmid Hassan',
    'Nazia Islam',
    'Kabir Hossain',
    'Shabnam Akter'
];

const bangladeshiAreas = [
    {
        division: 'Dhaka',
        areas: ['Gulshan', 'Banani', 'Dhanmondi', 'Mirpur', 'Uttara', 'Mohammadpur']
    },
    {
        division: 'Chittagong',
        areas: ['Agrabad', 'Nasirabad', 'Halishahar', 'GEC Circle', 'Patenga']
    },
    {
        division: 'Rajshahi',
        areas: ['Shaheb Bazar', 'Upashahar', 'Kazla', 'Vodra']
    },
    {
        division: 'Khulna',
        areas: ['Khalishpur', 'Sonadanga', 'Boyra', 'Daulatpur']
    }
];

const mobileNumbers = [
    '01712345678',
    '01812345678',
    '01912345678',
    '01612345678'
];

const generateFakeCustomer = () => {
    const randomDivision = bangladeshiAreas[Math.floor(Math.random() * bangladeshiAreas.length)];
    const randomArea = randomDivision.areas[Math.floor(Math.random() * randomDivision.areas.length)];
    const randomName = bangladeshiNames[Math.floor(Math.random() * bangladeshiNames.length)];
    
    // Generate a unique phone number
    const timestamp = Date.now().toString().slice(-8);
    const prefix = '017';
    const phone = prefix + timestamp;

    return {
        name: randomName,
        email: `${randomName.toLowerCase().replace(' ', '.')}.${timestamp}@example.com`,
        phone: phone,
        address: {
            street: `House ${Math.floor(Math.random() * 100)}, Road ${Math.floor(Math.random() * 20)}`,
            area: randomArea,
            city: randomDivision.division,
            division: randomDivision.division,
            postalCode: `${Math.floor(Math.random() * 9000) + 1000}`
        },
        preferredLanguage: Math.random() > 0.7 ? 'en' : 'bn',
        loyaltyPoints: Math.floor(Math.random() * 1000)
    };
};

module.exports = {
    generateFakeCustomer,
    bangladeshiNames,
    bangladeshiAreas,
    mobileNumbers
};