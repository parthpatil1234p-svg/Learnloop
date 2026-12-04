import type {
  FlashcardDeckContent,
  McqQuizContent,
  StructuredNotesContent,
  StudySetDetail,
  StudySetSummary,
} from "./types";

export const DEMO_STUDY_SET_ID = "11111111-1111-4111-8111-111111111111";

export const DEMO_STUDY_SET_SUMMARY: StudySetSummary = {
  id: DEMO_STUDY_SET_ID,
  title: "Transformer Architecture & Self-Attention",
  description:
    "Combined YouTube lecture transcript and CS224N slide deck explaining scaled dot-product attention, multi-head projections, positional encodings, and residual layer norms.",
  is_demo: true,
  source_count: 2,
};

const demoNotes: StructuredNotesContent = {
  mode: "structured_outline",
  title: "Transformer Architecture & Self-Attention Mastery",
  overview:
    "Transformers eliminate the sequential training bottleneck of RNNs by connecting every token pair in O(1) path length via scaled dot-product and multi-head attention, stabilized by positional encodings, residual connections, and causal decoder masking.",
  sections: [
    {
      heading: "Overcoming Sequential Recurrence Bottlenecks",
      summary: "Self-attention replaces step-by-step RNN state propagation with parallel sequence interactions.",
      bullets: [
        {
          point: "RNNs incur an O(n) sequential dependency path that blocks GPU parallelization across sequence steps.",
          citation_refs: [1],
        },
        {
          point: "Self-attention establishes an O(1) maximum path length between any two positions, improving long-range dependency learning.",
          citation_refs: [1],
        },
      ],
    },
    {
      heading: "Scaled Dot-Product & Multi-Head Attention",
      summary: "Scaling prevents softmax saturation while parallel heads capture diverse syntactic and semantic subspaces.",
      bullets: [
        {
          point: "Attention(Q,K,V) divides QK^T by sqrt(d_k) so large dot products do not push softmax into vanishing-gradient regions.",
          citation_refs: [2],
        },
        {
          point: "Multi-head attention runs h parallel projections (d_k = d_model / h) so the model attends to multiple subspaces simultaneously.",
          citation_refs: [3],
        },
      ],
    },
    {
      heading: "Positional Encoding, Residuals & Causal Masking",
      summary: "Order injection, skip connections, and future-token masking complete the architecture.",
      bullets: [
        {
          point: "Sinusoidal positional encodings inject token order because raw self-attention is permutation-equivariant.",
          citation_refs: [4],
        },
        {
          point: "Residual connections with LayerNorm stabilize deep stacks, while decoder masking sets future positions to -infinity before softmax.",
          citation_refs: [5],
        },
      ],
    },
  ],
  key_terms: [
    {
      term: "Scaled Dot-Product Attention",
      definition: "Computes weighted value averages using softmax((QK^T)/sqrt(d_k))V to prevent gradient saturation.",
      citation_refs: [2],
    },
    {
      term: "Multi-Head Attention",
      definition: "Projects Q, K, V into h lower-dimensional subspaces in parallel before concatenating outputs.",
      citation_refs: [3],
    },
    {
      term: "Causal Attention Mask",
      definition: "Sets future token logits (j > i) to negative infinity before softmax during autoregressive decoding.",
      citation_refs: [5],
    },
  ],
  exam_takeaways: [
    "Dividing by sqrt(d_k) keeps dot-product variance near 1 so softmax gradients stay healthy.",
    "Self-attention alone has zero notion of word order without positional encodings.",
    "Decoder self-attention requires -infinity masking before softmax, not after, to zero out future probabilities.",
  ],
  source_map: [
    { ref: 1, source_title: "Stanford CS224N: Attention & Transformers", locator: "00:45–02:30", source_type: "youtube" },
    { ref: 2, source_title: "Stanford CS224N: Attention & Transformers", locator: "04:10–06:15", source_type: "youtube" },
    { ref: 3, source_title: "Lecture_08_Transformer_Slides.pptx", locator: "Slide 4", source_type: "pptx" },
    { ref: 4, source_title: "Lecture_08_Transformer_Slides.pptx", locator: "Slide 7", source_type: "pptx" },
    { ref: 5, source_title: "Lecture_08_Transformer_Slides.pptx", locator: "Slide 10", source_type: "pptx" },
  ],
};

const demoFlashcards: FlashcardDeckContent = {
  deck_title: "Transformer Core Mechanisms",
  cards: [
    {
      id: "card_1",
      front: "What is the maximum path length between any two tokens in self-attention compared to an RNN?",
      back: "O(1) constant path length in self-attention versus O(n) sequential steps in an RNN.",
      hint: "Compare direct pairwise attention against step-by-step recurrence.",
      difficulty: "easy",
      citation_ref: 1,
    },
    {
      id: "card_2",
      front: "Why does scaled dot-product attention divide QK^T by sqrt(d_k)?",
      back: "To prevent large dot products from pushing softmax into flat regions with vanishingly small gradients.",
      hint: "Think about softmax slopes for large logits.",
      difficulty: "medium",
      citation_ref: 2,
    },
    {
      id: "card_3",
      front: "In multi-head attention, how is each head dimension d_k typically chosen?",
      back: "d_k = d_model / h, keeping total compute comparable to single-head full-dimension attention.",
      hint: "Model width divided evenly across heads.",
      difficulty: "easy",
      citation_ref: 3,
    },
    {
      id: "card_4",
      front: "Why does a Transformer require positional encodings?",
      back: "Self-attention is permutation-equivariant and has no recurrence or convolution to encode token order.",
      hint: "What happens if you shuffle tokens without position vectors?",
      difficulty: "medium",
      citation_ref: 4,
    },
    {
      id: "card_5",
      front: "How is causal autoregressive masking applied inside Transformer decoders?",
      back: "Future token positions (j > i) are set to negative infinity before the softmax step.",
      hint: "exp(-inf) equals zero probability.",
      difficulty: "medium",
      citation_ref: 5,
    },
  ],
  source_map: demoNotes.source_map,
};

const demoQuiz: McqQuizContent = {
  quiz_title: "Transformer Self-Attention Diagnostic Quiz",
  difficulty: "medium",
  questions: [
    {
      id: "q_1",
      question: "Why is the dot product QK^T divided by sqrt(d_k) before applying softmax?",
      options: [
        "To make the attention weight matrix strictly symmetric across queries and keys",
        "To stop large-magnitude dot products from saturating softmax and shrinking gradients",
        "To reduce time complexity from quadratic O(n^2) down to linear O(n)",
        "To inject absolute token order information directly into query vectors",
      ],
      correct_index: 1,
      explanation:
        "As key dimension d_k grows, dot products grow in variance, pushing softmax into flat tails with near-zero gradients. Scaling by 1/sqrt(d_k) stabilizes gradient flow.",
      option_rationales: [
        "Incorrect: QK^T remains asymmetric even after scaling.",
        "Correct: Scaling keeps logit variance near 1 so softmax gradients stay healthy.",
        "Incorrect: Scaling logits does not alter O(n^2) pairwise attention complexity.",
        "Incorrect: Token order comes from positional encodings, not the 1/sqrt(d_k) divisor.",
      ],
      topic_tag: "Scaled Attention",
      citation_ref: 2,
    },
    {
      id: "q_2",
      question: "Which bottleneck in Recurrent Neural Networks does self-attention directly eliminate during training?",
      options: [
        "Sequential token-by-token hidden state computation across time steps",
        "The need for floating-point matrix multiplications on GPUs",
        "Using embedding lookup tables for subword vocabularies",
        "Computing cross-entropy loss over predicted output tokens",
      ],
      correct_index: 0,
      explanation:
        "RNN hidden state h_t depends on h_{t-1}, creating an O(n) sequential chain. Self-attention computes all pairwise token interactions in parallel.",
      option_rationales: [
        "Correct: Self-attention removes step-by-step recurrence so sequences train in parallel.",
        "Incorrect: Transformers heavily rely on dense matrix multiplications.",
        "Incorrect: Transformers still embed input tokens before positional encoding.",
        "Incorrect: Cross-entropy loss remains standard for language model training.",
      ],
      topic_tag: "Parallelization",
      citation_ref: 1,
    },
    {
      id: "q_3",
      question: "When enforcing causal generation in a Transformer decoder, how are future tokens blocked?",
      options: [
        "By multiplying future attention probabilities by 0.5 after softmax",
        "By removing LayerNorm from the decoder self-attention block",
        "By reversing the sequence order prior to positional encoding",
        "By adding negative infinity to future positions (j > i) before softmax",
      ],
      correct_index: 3,
      explanation:
        "Adding -infinity before softmax forces exp(-inf) = 0, guaranteeing zero attention weight on future tokens while remaining weights sum to 1.",
      option_rationales: [
        "Incorrect: Scaling by 0.5 still leaks future context.",
        "Incorrect: LayerNorm normalizes activations and does not block future tokens.",
        "Incorrect: Reversing sequence order does not stop bidirectional attention.",
        "Correct: Pre-softmax -infinity masking zeroes future attention probabilities cleanly.",
      ],
      topic_tag: "Causal Masking",
      citation_ref: 5,
    },
  ],
  source_map: demoNotes.source_map,
};

export const DEMO_STUDY_SET_DETAIL: StudySetDetail = {
  study_set: DEMO_STUDY_SET_SUMMARY,
  sources: [
    {
      id: "22222222-2222-4222-8222-222222222221",
      study_set_id: DEMO_STUDY_SET_ID,
      source_type: "youtube",
      title: "Stanford CS224N: Attention & Transformers (Demo Lecture)",
      origin_url: "https://www.youtube.com/watch?v=demo-transformer-lecture",
      status: "ready",
      char_count: 1820,
      token_estimate: 455,
    },
    {
      id: "22222222-2222-4222-8222-222222222222",
      study_set_id: DEMO_STUDY_SET_ID,
      source_type: "pptx",
      title: "Lecture_08_Transformer_Slides.pptx",
      status: "ready",
      char_count: 1460,
      token_estimate: 365,
    },
  ],
  artifacts: [
    {
      id: "44444444-4444-4444-8444-444444444401",
      study_set_id: DEMO_STUDY_SET_ID,
      artifact_type: "notes",
      variant: "structured_outline",
      prompt_version: "v1.0.0",
      model_used: "gemini/gemini-2.5-flash",
      content: demoNotes,
    },
    {
      id: "44444444-4444-4444-8444-444444444402",
      study_set_id: DEMO_STUDY_SET_ID,
      artifact_type: "flashcards",
      variant: "8",
      prompt_version: "v1.0.0",
      model_used: "gemini/gemini-2.5-flash",
      content: demoFlashcards,
    },
    {
      id: "44444444-4444-4444-8444-444444444403",
      study_set_id: DEMO_STUDY_SET_ID,
      artifact_type: "quiz",
      variant: "medium",
      prompt_version: "v1.0.0",
      model_used: "gemini/gemini-2.5-flash",
      content: demoQuiz,
    },
  ],
  flashcard_progress: [],
  chat_messages: [
    {
      id: "demo-msg-1",
      role: "user",
      content: "Why do Transformers divide QK^T by sqrt(d_k) instead of using raw dot products?",
      citations: [],
      grounding_mode: "strict",
      socratic_mode: false,
    },
    {
      id: "demo-msg-2",
      role: "assistant",
      content:
        "When the key dimension $d_k$ is large, raw dot products $Q \\cdot K^T$ grow large in magnitude, pushing the softmax function into flat regions where gradients become extremely small [2]. Dividing by $\\sqrt{d_k}$ normalizes dot-product variance so backpropagation remains stable [2].",
      citations: [
        {
          ref: 2,
          source_title: "Stanford CS224N: Attention & Transformers",
          locator: "04:10–06:15",
          source_type: "youtube",
        },
      ],
      grounding_mode: "strict",
      socratic_mode: false,
      model_used: "gemini/gemini-2.5-flash",
    },
  ],
  offline_preview: true,
};
