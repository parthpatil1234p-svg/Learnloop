-- Pre-Seeded Public Demo Study Set for Instant Judge & Visitor Walkthroughs
-- Safe to re-run (uses ON CONFLICT DO NOTHING)

insert into public.study_sets (id, owner_id, guest_token_hash, is_demo, title, description)
values (
  '11111111-1111-4111-8111-111111111111',
  null,
  null,
  true,
  'Transformer Architecture & Self-Attention',
  'Combined YouTube lecture transcript and CS224N slide deck explaining scaled dot-product attention, multi-head projections, positional encodings, and residual layer norms.'
)
on conflict (id) do nothing;

insert into public.sources (id, study_set_id, source_type, title, origin_url, status, char_count, token_estimate, metadata)
values
  (
    '22222222-2222-4222-8222-222222222221',
    '11111111-1111-4111-8111-111111111111',
    'youtube',
    'Stanford CS224N: Attention & Transformers (Demo Lecture)',
    'https://www.youtube.com/watch?v=demo-transformer-lecture',
    'ready',
    1820,
    455,
    '{"video_id": "demo-transformer", "duration_label": "14:20", "demo": true}'::jsonb
  ),
  (
    '22222222-2222-4222-8222-222222222222',
    '11111111-1111-4111-8111-111111111111',
    'pptx',
    'Lecture_08_Transformer_Slides.pptx',
    null,
    'ready',
    1460,
    365,
    '{"slide_count": 12, "demo": true}'::jsonb
  )
on conflict (id) do nothing;

insert into public.source_chunks (id, study_set_id, source_id, chunk_index, locator, content, metadata)
values
  (
    '33333333-3333-4333-8333-333333333301',
    '11111111-1111-4111-8111-111111111111',
    '22222222-2222-4222-8222-222222222221',
    0,
    '00:45–02:30',
    'Recurrent neural networks process tokens sequentially, creating an O(n) sequential bottleneck that prevents parallelization during training and causes long-range dependencies to fade across many steps. The Transformer replaces recurrence entirely with self-attention, giving any two tokens an O(1) path length regardless of distance in the sequence.',
    '{"demo": true}'::jsonb
  ),
  (
    '33333333-3333-4333-8333-333333333302',
    '11111111-1111-4111-8111-111111111111',
    '22222222-2222-4222-8222-222222222221',
    1,
    '04:10–06:15',
    'Scaled dot-product attention computes Attention(Q, K, V) = softmax((Q * K^T) / sqrt(d_k)) * V. Dividing by sqrt(d_k) is critical when the key dimension d_k is large: without scaling, dot products grow large in magnitude, pushing the softmax function into flat regions with extremely small gradients that stall backpropagation.',
    '{"demo": true}'::jsonb
  ),
  (
    '33333333-3333-4333-8333-333333333303',
    '11111111-1111-4111-8111-111111111111',
    '22222222-2222-4222-8222-222222222222',
    0,
    'Slide 4',
    'Multi-head attention projects queries, keys, and values h times with distinct learned linear projections (W_i^Q, W_i^K, W_i^V) to lower dimension d_k = d_model / h. Running attention in parallel heads allows the model to attend jointly to syntactic relations, coreference, and semantic meaning across different representation subspaces.',
    '{"demo": true}'::jsonb
  ),
  (
    '33333333-3333-4333-8333-333333333304',
    '11111111-1111-4111-8111-111111111111',
    '22222222-2222-4222-8222-222222222222',
    1,
    'Slide 7',
    'Because self-attention is permutation-equivariant and contains no recurrence or convolution, positional encodings must be added to input embeddings to inject token order. The original paper uses fixed sinusoidal functions of different frequencies so relative offsets PE(pos+k) can be represented as linear transformations of PE(pos).',
    '{"demo": true}'::jsonb
  ),
  (
    '33333333-3333-4333-8333-333333333305',
    '11111111-1111-4111-8111-111111111111',
    '22222222-2222-4222-8222-222222222222',
    2,
    'Slide 10',
    'Each Transformer encoder and decoder block wraps sub-layers in residual skip connections followed by Layer Normalization: LayerNorm(x + Sublayer(x)). In the decoder, masked self-attention sets future token scores (j > i) to negative infinity before softmax to preserve causal autoregressive generation.',
    '{"demo": true}'::jsonb
  )
on conflict (id) do nothing;

insert into public.study_artifacts (id, study_set_id, artifact_type, variant, prompt_version, model_used, content)
values
  (
    '44444444-4444-4444-8444-444444444401',
    '11111111-1111-4111-8111-111111111111',
    'notes',
    'structured_outline',
    'v1.0.0',
    'gemini/gemini-2.5-flash',
    '{
      "mode": "structured_outline",
      "title": "Transformer Architecture & Self-Attention Mastery",
      "overview": "Transformers eliminate the sequential training bottleneck of RNNs by connecting every token pair in O(1) path length via scaled dot-product and multi-head attention, stabilized by positional encodings, residual connections, and causal decoder masking.",
      "sections": [
        {
          "heading": "1. Overcoming Sequential Recurrence Bottlenecks",
          "summary": "Self-attention replaces step-by-step RNN state propagation with parallel sequence interactions.",
          "bullets": [
            {"point": "RNNs incur an O(n) sequential dependency path that blocks GPU parallelization across sequence steps.", "citation_refs": [1]},
            {"point": "Self-attention establishes an O(1) maximum path length between any two positions, improving long-range dependency learning.", "citation_refs": [1]}
          ]
        },
        {
          "heading": "2. Scaled Dot-Product & Multi-Head Attention",
          "summary": "Scaling prevents softmax saturation while parallel heads capture diverse syntactic and semantic subspaces.",
          "bullets": [
            {"point": "Attention(Q,K,V) divides QK^T by sqrt(d_k) so large dot products do not push softmax into vanishing-gradient regions.", "citation_refs": [2]},
            {"point": "Multi-head attention runs h parallel projections (d_k = d_model / h) so the model attends to multiple subspaces simultaneously.", "citation_refs": [3]}
          ]
        },
        {
          "heading": "3. Positional Encoding, Residuals & Causal Masking",
          "summary": "Order injection, skip connections, and future-token masking complete the architecture.",
          "bullets": [
            {"point": "Sinusoidal positional encodings inject token order because raw self-attention is permutation-equivariant.", "citation_refs": [4]},
            {"point": "Residual connections with LayerNorm stabilize deep stacks, while decoder masking sets future positions to -infinity before softmax.", "citation_refs": [5]}
          ]
        }
      ],
      "key_terms": [
        {"term": "Scaled Dot-Product Attention", "definition": "Computes weighted value averages using softmax((QK^T)/sqrt(d_k))V to prevent gradient saturation.", "citation_refs": [2]},
        {"term": "Multi-Head Attention", "definition": "Projects Q, K, V into h lower-dimensional subspaces in parallel before concatenating outputs.", "citation_refs": [3]},
        {"term": "Causal Attention Mask", "definition": "Sets future token logits (j > i) to negative infinity before softmax during autoregressive decoding.", "citation_refs": [5]}
      ],
      "exam_takeaways": [
        "Dividing by sqrt(d_k) keeps dot-product variance near 1 so softmax gradients stay healthy.",
        "Self-attention alone has zero notion of word order without positional encodings.",
        "Decoder self-attention requires -infinity masking before softmax, not after, to zero out future probabilities."
      ],
      "source_map": [
        {"ref": 1, "source_title": "Stanford CS224N: Attention & Transformers (Demo Lecture)", "locator": "00:45–02:30", "source_type": "youtube"},
        {"ref": 2, "source_title": "Stanford CS224N: Attention & Transformers (Demo Lecture)", "locator": "04:10–06:15", "source_type": "youtube"},
        {"ref": 3, "source_title": "Lecture_08_Transformer_Slides.pptx", "locator": "Slide 4", "source_type": "pptx"},
        {"ref": 4, "source_title": "Lecture_08_Transformer_Slides.pptx", "locator": "Slide 7", "source_type": "pptx"},
        {"ref": 5, "source_title": "Lecture_08_Transformer_Slides.pptx", "locator": "Slide 10", "source_type": "pptx"}
      ]
    }'::jsonb
  ),
  (
    '44444444-4444-4444-8444-444444444402',
    '11111111-1111-4111-8111-111111111111',
    'flashcards',
    '8',
    'v1.0.0',
    'gemini/gemini-2.5-flash',
    '{
      "deck_title": "Transformer Core Mechanisms",
      "cards": [
        {"id": "card_1", "front": "What is the maximum path length between any two tokens in self-attention compared to an RNN?", "back": "O(1) constant path length in self-attention versus O(n) sequential steps in an RNN.", "hint": "Compare direct pairwise attention against step-by-step recurrence.", "difficulty": "easy", "citation_ref": 1},
        {"id": "card_2", "front": "Why does scaled dot-product attention divide QK^T by sqrt(d_k)?", "back": "To prevent large dot products from pushing softmax into flat regions with vanishingly small gradients.", "hint": "Think about what happens to softmax slopes for huge logits.", "difficulty": "medium", "citation_ref": 2},
        {"id": "card_3", "front": "In multi-head attention, how is each head dimension d_k typically chosen?", "back": "d_k = d_model / h, keeping total compute comparable to single-head full-dimension attention.", "hint": "It divides the model width evenly across heads.", "difficulty": "easy", "citation_ref": 3},
        {"id": "card_4", "front": "Why does a Transformer require positional encodings?", "back": "Self-attention is permutation-equivariant and has no recurrence or convolution to encode token order.", "hint": "What happens if you shuffle input tokens without position vectors?", "difficulty": "medium", "citation_ref": 4},
        {"id": "card_5", "front": "Why did the original Transformer choose sinusoidal functions for positional encoding?", "back": "Relative positions PE(pos+k) can be represented as linear transformations of PE(pos).", "hint": "Think of trigonometric angle-addition identities.", "difficulty": "hard", "citation_ref": 4},
        {"id": "card_6", "front": "How is causal autoregressive masking applied inside Transformer decoders?", "back": "Future token positions (j > i) are set to negative infinity before the softmax step.", "hint": "exp(-inf) equals zero probability.", "difficulty": "medium", "citation_ref": 5},
        {"id": "card_7", "front": "What stabilization wraps every Transformer encoder and decoder sub-layer?", "back": "A residual skip connection followed by Layer Normalization: LayerNorm(x + Sublayer(x)).", "hint": "Combines identity skip path with per-token feature normalization.", "difficulty": "easy", "citation_ref": 5},
        {"id": "card_8", "front": "What key capability does running h attention heads in parallel unlock?", "back": "Attending simultaneously to information from different representation subspaces such as syntax and coreference.", "hint": "One head cannot easily specialize in everything at once.", "difficulty": "medium", "citation_ref": 3}
      ],
      "source_map": [
        {"ref": 1, "source_title": "Stanford CS224N: Attention & Transformers (Demo Lecture)", "locator": "00:45–02:30", "source_type": "youtube"},
        {"ref": 2, "source_title": "Stanford CS224N: Attention & Transformers (Demo Lecture)", "locator": "04:10–06:15", "source_type": "youtube"},
        {"ref": 3, "source_title": "Lecture_08_Transformer_Slides.pptx", "locator": "Slide 4", "source_type": "pptx"},
        {"ref": 4, "source_title": "Lecture_08_Transformer_Slides.pptx", "locator": "Slide 7", "source_type": "pptx"},
        {"ref": 5, "source_title": "Lecture_08_Transformer_Slides.pptx", "locator": "Slide 10", "source_type": "pptx"}
      ]
    }'::jsonb
  ),
  (
    '44444444-4444-4444-8444-444444444403',
    '11111111-1111-4111-8111-111111111111',
    'quiz',
    'medium',
    'v1.0.0',
    'gemini/gemini-2.5-flash',
    '{
      "quiz_title": "Transformer Self-Attention Diagnostic Quiz",
      "difficulty": "medium",
      "questions": [
        {
          "id": "q_1",
          "question": "Why is the dot product QK^T divided by sqrt(d_k) before applying softmax in scaled dot-product attention?",
          "options": [
            "To make the attention weight matrix strictly symmetric across queries and keys",
            "To stop large-magnitude dot products from saturating softmax and shrinking gradients",
            "To reduce time complexity from quadratic O(n^2) down to linear O(n)",
            "To inject absolute token order information directly into query vectors"
          ],
          "correct_index": 1,
          "explanation": "As key dimension d_k grows, dot products grow in variance, pushing softmax into flat tails with near-zero gradients. Scaling by 1/sqrt(d_k) stabilizes gradient flow.",
          "option_rationales": [
            "Incorrect: QK^T is generally asymmetric even after scaling.",
            "Correct: Scaling keeps logit variance near 1 so softmax gradients remain healthy.",
            "Incorrect: Scaling logits does not change the O(n^2) pairwise attention matrix size.",
            "Incorrect: Token order comes from positional encodings, not the 1/sqrt(d_k) divisor."
          ],
          "topic_tag": "Scaled Attention",
          "citation_ref": 2
        },
        {
          "id": "q_2",
          "question": "Which bottleneck in Recurrent Neural Networks does self-attention directly eliminate during training?",
          "options": [
            "Sequential token-by-token hidden state computation across time steps",
            "The need for floating-point matrix multiplications on GPUs",
            "Using embedding lookup tables for subword vocabularies",
            "Computing cross-entropy loss over predicted output tokens"
          ],
          "correct_index": 0,
          "explanation": "RNN hidden state h_t depends on h_{t-1}, creating an O(n) sequential chain. Self-attention computes all pairwise token interactions in parallel with O(1) path length.",
          "option_rationales": [
            "Correct: Self-attention removes step-by-step recurrence so sequences train in parallel.",
            "Incorrect: Transformers heavily rely on dense GPU matrix multiplications.",
            "Incorrect: Transformers still embed input tokens before positional encoding.",
            "Incorrect: Cross-entropy loss remains standard for language model training."
          ],
          "topic_tag": "Parallelization",
          "citation_ref": 1
        },
        {
          "id": "q_3",
          "question": "What advantage does multi-head attention provide over a single large attention head of dimension d_model?",
          "options": [
            "It removes the need for residual skip connections and LayerNorm",
            "It eliminates positional encodings for long documents",
            "It enables attending to multiple distinct representation subspaces in parallel",
            "It compresses the context window into a single fixed-length recurrent vector"
          ],
          "correct_index": 2,
          "explanation": "Projecting Q, K, and V into h separate subspaces lets different heads track syntactic dependencies, semantic roles, and coreference concurrently.",
          "option_rationales": [
            "Incorrect: Transformers still apply residual connections and LayerNorm around every sub-layer.",
            "Incorrect: Multi-head attention remains permutation-equivariant without positional encodings.",
            "Correct: Parallel lower-dimensional heads capture diverse relationships simultaneously.",
            "Incorrect: Transformers avoid compressing sequences into one fixed bottleneck vector."
          ],
          "topic_tag": "Multi-Head",
          "citation_ref": 3
        },
        {
          "id": "q_4",
          "question": "What happens if self-attention receives token embeddings without positional encodings?",
          "options": [
            "Gradient norms immediately explode to infinity on the first forward pass",
            "The layer becomes permutation-equivariant and cannot distinguish token ordering",
            "Decoder masking automatically infers word positions from left to right",
            "The output dimension shrinks from d_model to d_k"
          ],
          "correct_index": 1,
          "explanation": "Without positional encodings, swapping two input tokens swaps their outputs identically because self-attention has no built-in order sensitivity.",
          "option_rationales": [
            "Incorrect: Removing positional encodings affects order sensitivity, not numerical overflow.",
            "Correct: Pure self-attention treats inputs like an unordered set without position signals.",
            "Incorrect: Causal masks block future positions but do not supply continuous offset embeddings.",
            "Incorrect: Multi-head output projection restores dimension d_model regardless."
          ],
          "topic_tag": "Positional Encoding",
          "citation_ref": 4
        },
        {
          "id": "q_5",
          "question": "When enforcing causal autoregressive generation in a Transformer decoder, how are future tokens blocked?",
          "options": [
            "By multiplying future attention probabilities by 0.5 after softmax",
            "By removing LayerNorm from the decoder self-attention block",
            "By reversing the sequence order prior to positional encoding",
            "By adding negative infinity to future positions (j > i) before softmax"
          ],
          "correct_index": 3,
          "explanation": "Adding -infinity before softmax forces exp(-inf) = 0, guaranteeing zero attention weight on future tokens while remaining weights sum to 1.",
          "option_rationales": [
            "Incorrect: Scaling by 0.5 still leaks future information into the current representation.",
            "Incorrect: LayerNorm normalizes activations and is unrelated to causal masking.",
            "Incorrect: Reversing sequence order does not prevent bidirectional leakage.",
            "Correct: Pre-softmax -infinity masking zeroes future attention probabilities cleanly."
          ],
          "topic_tag": "Causal Masking",
          "citation_ref": 5
        }
      ],
      "source_map": [
        {"ref": 1, "source_title": "Stanford CS224N: Attention & Transformers (Demo Lecture)", "locator": "00:45–02:30", "source_type": "youtube"},
        {"ref": 2, "source_title": "Stanford CS224N: Attention & Transformers (Demo Lecture)", "locator": "04:10–06:15", "source_type": "youtube"},
        {"ref": 3, "source_title": "Lecture_08_Transformer_Slides.pptx", "locator": "Slide 4", "source_type": "pptx"},
        {"ref": 4, "source_title": "Lecture_08_Transformer_Slides.pptx", "locator": "Slide 7", "source_type": "pptx"},
        {"ref": 5, "source_title": "Lecture_08_Transformer_Slides.pptx", "locator": "Slide 10", "source_type": "pptx"}
      ]
    }'::jsonb
  )
on conflict (id) do nothing;
