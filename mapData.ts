import { MapQuiz } from '../types/curriculum';

export const MAP_QUIZZES: MapQuiz[] = [
  {
    id: 'arab-world-map',
    gradeId: 'grade-6',
    title: 'خريطة الوطن العربي الصماء (المضايق والجبال والبحار)',
    mapType: 'arab_world',
    description: 'خريطة جغرافية حقيقية للوطن العربي (22 دولة عربية) للتدرب على المضايق الاستراتيجية والبحار والجبال.',
    points: [
      {
        id: 'p1',
        number: 1,
        label: 'مضيق باب المندب',
        xPercent: 76.5,
        yPercent: 60.8,
        coordinates: [43.333, 12.583],
        category: 'مضيق',
        hint: 'مضيق عربي خالص يصل بين البحر الأحمر وخليج عدن وتشرف عليه اليمن وجيبوتي.'
      },
      {
        id: 'p2',
        number: 2,
        label: 'مضيق هرمز',
        xPercent: 92.2,
        yPercent: 37.0,
        coordinates: [56.5, 26.6],
        category: 'مضيق',
        hint: 'يصل بين الخليج العربي وخليج عُمان وتشرف عليه دولة عُمان وإيران.'
      },
      {
        id: 'p3',
        number: 3,
        label: 'قناة السويس',
        xPercent: 63.5,
        yPercent: 29.7,
        coordinates: [32.492, 30.573],
        category: 'قناة',
        hint: 'ممر مائي مصري استراتيجي يربط البحر الأبيض المتوسط بالبحر الأحمر.'
      },
      {
        id: 'p4',
        number: 4,
        label: 'مضيق جبل طارق',
        xPercent: 18.0,
        yPercent: 19.5,
        coordinates: [-5.5, 35.95],
        category: 'مضيق',
        hint: 'يصل بين البحر الأبيض المتوسط والمحيط الأطلنطي وتشرف عليه المغرب وإسبانيا.'
      },
      {
        id: 'p5',
        number: 5,
        label: 'جبال أطلس',
        xPercent: 19.1,
        yPercent: 26.7,
        coordinates: [-4.5, 32.2],
        category: 'جبل',
        hint: 'سلاسل جبال التوائية تمتد في بلاد المغرب العربي (المغرب والجزائر وتونس).'
      },
      {
        id: 'p6',
        number: 6,
        label: 'البحر الأحمر',
        xPercent: 70.0,
        yPercent: 46.7,
        coordinates: [38.2, 21.0],
        category: 'بحر',
        hint: 'بحر انكساري يفصل بين الجناح الإفريقي والجناح الآسيوي للوطن العربي.'
      },
      {
        id: 'p7',
        number: 7,
        label: 'المحيط الأطلنطي',
        xPercent: 7.8,
        yPercent: 39.8,
        coordinates: [-14.0, 25.0],
        category: 'بحر',
        hint: 'الحد الغربي الطبيعي للوطن العربي.'
      },
      {
        id: 'p8',
        number: 8,
        label: 'هضبة نجد',
        xPercent: 77.9,
        yPercent: 40.7,
        coordinates: [44.5, 24.5],
        category: 'إقليم',
        hint: 'هضبة تقع في وسط شبه الجزيرة العربية بالجناح الآسيوي.'
      }
    ]
  },
  {
    id: 'egypt-map',
    gradeId: 'grade-4',
    title: 'خريطة جمهورية مصر العربية الصماء',
    mapType: 'egypt',
    description: 'خريطة جغرافية دقيقة لحدود مصر وبحارها ونهر النيل وشبه جزيرة سيناء وبحيرة ناصر.',
    points: [
      {
        id: 'ep1',
        number: 1,
        label: 'البحر المتوسط',
        xPercent: 48.4,
        yPercent: 10.0,
        coordinates: [30.5, 31.7],
        category: 'بحر',
        hint: 'الحد الطبيعي لمصر من جهة الشمال.'
      },
      {
        id: 'ep2',
        number: 2,
        label: 'البحر الأحمر',
        xPercent: 74.6,
        yPercent: 60.3,
        coordinates: [35.2, 25.8],
        category: 'بحر',
        hint: 'الحد الطبيعي لمصر من جهة الشرق ويتميز بالشعاب المرجانية.'
      },
      {
        id: 'ep3',
        number: 3,
        label: 'نهر النيل شريان الحياة',
        xPercent: 51.6,
        yPercent: 48.5,
        coordinates: [31.1, 27.2],
        category: 'نهر',
        hint: 'أطول أنهار العالم وقامت على ضفافه أقدم حضارات التاريخ البشري.'
      },
      {
        id: 'ep4',
        number: 4,
        label: 'شبه جزيرة سيناء',
        xPercent: 66.2,
        yPercent: 28.2,
        coordinates: [33.7, 29.6],
        category: 'إقليم',
        hint: 'أرض الفيروز وبوابة مصر الشرقية وحصنها المنيع.'
      },
      {
        id: 'ep5',
        number: 5,
        label: 'بحيرة ناصر (السد العالي)',
        xPercent: 58.4,
        yPercent: 84.8,
        coordinates: [32.3, 22.8],
        category: 'نهر',
        hint: 'أكبر بحيرة صناعية في العالم لتخزين مياه الفيضان وحماية مصر من الجفاف.'
      }
    ]
  },
  {
    id: 'world-map',
    gradeId: 'sec-3',
    title: 'خريطة العالم الاستراتيجية الصماء (للإعدادي والثانوية العامة)',
    mapType: 'world',
    description: 'خريطة العالم الحقيقية للتدرب على أهم المضايق والقنوات الدولية والسلاسل الجبلية والأنهار والمحيطات.',
    points: [
      {
        id: 'wp1',
        number: 1,
        label: 'مضيق جبل طارق',
        xPercent: 48.6,
        yPercent: 35.0,
        coordinates: [-5.5, 35.95],
        category: 'مضيق',
        hint: 'يربط البحر المتوسط بالمحيط الأطلنطي وتتحكم فيه المغرب وإسبانيا.'
      },
      {
        id: 'wp2',
        number: 2,
        label: 'قناة السويس',
        xPercent: 58.4,
        yPercent: 37.3,
        coordinates: [32.492, 30.573],
        category: 'قناة',
        hint: 'شريان الملاحة المصري الرابط بين البحر الأحمر والمتوسط وأقصر طريق بين الشرق والغرب.'
      },
      {
        id: 'wp3',
        number: 3,
        label: 'مضيق باب المندب',
        xPercent: 61.6,
        yPercent: 44.8,
        coordinates: [43.333, 12.583],
        category: 'مضيق',
        hint: 'المدخل الجنوبي للبحر الأحمر وتشرف عليه اليمن وجيبوتي.'
      },
      {
        id: 'wp4',
        number: 4,
        label: 'مضيق هرمز',
        xPercent: 64.8,
        yPercent: 38.8,
        coordinates: [56.5, 26.6],
        category: 'مضيق',
        hint: 'أهم ممر لنقل البترول العالمي بين الخليج العربي وخليج عُمان.'
      },
      {
        id: 'wp5',
        number: 5,
        label: 'قناة بنما',
        xPercent: 28.5,
        yPercent: 46.2,
        coordinates: [-79.9, 9.1],
        category: 'قناة',
        hint: 'قناة ملاحية استراتيجية تصل المحيط الأطلنطي بالمحيط الهادي وسط الأمريكتين.'
      },
      {
        id: 'wp6',
        number: 6,
        label: 'مضيق بيرنج',
        xPercent: 14.4,
        yPercent: 23.2,
        coordinates: [-168.9, 65.8],
        category: 'مضيق',
        hint: 'يفصل قارة آسيا عن قارة أمريكا الشمالية ويصل المحيط القطبي الشمالي بالهادي.'
      },
      {
        id: 'wp7',
        number: 7,
        label: 'جبال الهيمالايا وهضبة التبت',
        xPercent: 72.5,
        yPercent: 38.3,
        coordinates: [86.9, 28.0],
        category: 'جبل',
        hint: 'أعلى جبال وهضاب العالم (سقف العالم) في وسط قارة آسيا بين الهند والصين.'
      },
      {
        id: 'wp8',
        number: 8,
        label: 'جبال الأنديز',
        xPercent: 31.8,
        yPercent: 59.2,
        coordinates: [-69.5, -22.0],
        category: 'جبل',
        hint: 'أطول سلسلة جبلية في العالم غرب أمريكا الجنوبية وتفصل بين تشيلي والأرجنتين.'
      },
      {
        id: 'wp9',
        number: 9,
        label: 'حوض نهر الأمازون',
        xPercent: 33.9,
        yPercent: 51.5,
        coordinates: [-60.0, -3.5],
        category: 'نهر',
        hint: 'أوسع سهول فيضية وأكبر غابات استوائية في العالم بأمريكا الجنوبية.'
      },
      {
        id: 'wp10',
        number: 10,
        label: 'المحيط الهادي',
        xPercent: 10.9,
        yPercent: 50.0,
        coordinates: [-145.0, 0.0],
        category: 'بحر',
        hint: 'أكبر محيطات العالم مساحةً ويحد الأمريكتين غرباً وآسيا وأستراليا شرقاً.'
      }
    ]
  }
];
