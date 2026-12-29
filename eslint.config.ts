import antfu from '@antfu/eslint-config'

export default antfu({
  // === ПРЕСЕТЫ ===
  vue: true,
  formatters: true,
  typescript: true,
  antislop: true,

  // === ИСКЛЮЧЕНИЯ ===
  ignores: [
    'dist/**',
    '.nuxt/**',
    '.output/**',
    'app/components/01.kit/HIcon/model/*.json',
  ],

  rules: {
    // === БАЗОВЫЕ ПРАВИЛА ===
    'max-lines': ['warn', { max: 300, skipBlankLines: true, skipComments: true }],
    /** Предупреждает о цикломатической сложности функции выше 10. */
    'complexity': ['warn', 10],

    // === ФОРМАТИРОВАНИЕ КОДА ===
    /** Отделяет импорты, управляющие конструкции и return пустыми строками. */
    'style/padding-line-between-statements': [
      'error',
      { blankLine: 'always', prev: 'import', next: '*' },
      { blankLine: 'never', prev: 'import', next: 'import' },
      { blankLine: 'always', prev: '*', next: ['if', 'for', 'while', 'switch', 'try'] },
      { blankLine: 'always', prev: ['if', 'for', 'while', 'switch', 'try'], next: '*' },
      { blankLine: 'always', prev: '*', next: 'return' },
    ],

    /** Переносы внутри скобок при четырёх и более параметрах или аргументах. */
    'style/function-paren-newline': ['error', { minItems: 3 }],
    /** Переносы в фигурных скобках при пяти свойствах или многострочной записи. */
    'style/object-curly-newline': ['error', {
      ExportDeclaration: { consistent: true, minProperties: 5, multiline: true },
      ObjectExpression: { consistent: true, minProperties: 5, multiline: true },
      ObjectPattern: { consistent: true, minProperties: 5, multiline: true },
    }],
    /** Свойства многострочного объекта на отдельных строках. */
    'style/object-property-newline': ['error', {
      allowAllPropertiesOnSameLine: true,
    }],

    // === VUE: ИМЕНОВАНИЕ КОМПОНЕНТОВ ===
    'vue/component-name-in-template-casing': [
      'error',
      'kebab-case',
      {
        registeredComponentsOnly: false,
        ignores: [
          'i18n-t',
          'component',
          'router-view',
          'router-link',
          'transition',
          'transition-group',
        ],
      },
    ],
    'vue/component-definition-name-casing': [
      'error',
      'PascalCase',
    ],
    /** Запрещает зарезервированные имена компонентов. */
    'vue/no-reserved-component-names': 'error',

    // === VUE: СТРУКТУРА КОМПОНЕНТА ===
    /** Порядок блоков SFC: script, template, style. */
    'vue/block-order': ['error', {
      order: ['script', 'template', 'style'],
    }],
    /** Пустая строка между блоками SFC. */
    'vue/padding-line-between-blocks': ['error', 'always'],
    /** Единый порядок макросов в script setup. */
    'vue/define-macros-order': [
      'error',
      {
        order: [
          'defineOptions',
          'defineProps',
          'defineEmits',
          'defineSlots',
        ],
      },
    ],
    'vue/prefer-import-from-vue': 'error',

    // === VUE: PROPS И СОБЫТИЯ ===
    'vue/prop-name-casing': ['error', 'camelCase'],
    'vue/require-prop-types': 'error',
    'vue/require-default-prop': 'warn',
    'vue/no-mutating-props': 'error',
    'vue/define-props-declaration': ['error', 'type-based'],
    'vue/define-emits-declaration': ['error', 'type-based'],
    'vue/custom-event-name-casing': [
      'error',
      'camelCase',
      {
        ignores: ['/^update:[a-z]+$/'],
      },
    ],
    'vue/v-on-event-hyphenation': [
      'error',
      'always',
      {
        autofix: true,
      },
    ],

    // === VUE: ОФОРМЛЕНИЕ ШАБЛОНОВ ===
    'vue/attribute-hyphenation': [
      'error',
      'always',
    ],
    'vue/max-attributes-per-line': [
      'error',
      {
        singleline: 1,
        multiline: 1,
      },
    ],

    'vue/first-attribute-linebreak': [
      'error',
      {
        singleline: 'ignore',
        multiline: 'below',
      },
    ],

    'vue/html-closing-bracket-newline': [
      'error',
      {
        singleline: 'never',
        multiline: 'always',
      },
    ],

    /** Содержимое и закрывающий тег многострочного элемента идут отдельными строками. */
    'vue/multiline-html-element-content-newline': ['error', { ignoreWhenEmpty: true, ignores: ['pre', 'textarea'] }],

    'vue/attributes-order': [
      'error',
      {
        order: [
          'DEFINITION', // is
          'LIST_RENDERING', // v-for
          'CONDITIONALS', // v-if, v-else-if, v-else, v-show, v-cloak
          'RENDER_MODIFIERS', // v-pre, v-once
          'GLOBAL', // id
          'UNIQUE', // ref, key
          'SLOT', // v-slot, slot
          'TWO_WAY_BINDING', // v-model
          'OTHER_DIRECTIVES', // v-custom-directive
          'OTHER_ATTR', // all other attributes
          'EVENTS', // @click, v-on
          'CONTENT', // v-text, v-html
        ],
        alphabetical: false,
      },
    ],

    'vue/prefer-separate-static-class': 'error',
    'vue/html-quotes': ['error', 'double'],

    'vue/html-indent': [
      'error',
      2,
      {
        attribute: 1,
        baseIndent: 1,
        closeBracket: 0,
        alignAttributesVertically: true,
      },
    ],
    'vue/prefer-true-attribute-shorthand': ['error', 'always'],

    // === VUE: КАЧЕСТВО И СОВМЕСТИМОСТЬ ===
    'vue/no-deprecated-dollar-scopedslots-api': 'error',
    'vue/no-deprecated-filter': 'error',
    'vue/no-unused-vars': 'error',
    'vue/no-unused-components': 'error',

    // === TYPESCRIPT ===
    'ts/no-explicit-any': 'warn',
    'ts/no-unused-vars': ['error', {
      argsIgnorePattern: '^_',
      varsIgnorePattern: '^_',
    }],
  },
})
