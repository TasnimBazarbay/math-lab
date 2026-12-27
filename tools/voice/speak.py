# Kokoro voice for Math Lab. The helper libraries regex and spacy do not run on this computer. They only split text into words,
# and they are not needed: the small reader below looks every word up in the pronunciation dictionary of Kokoro (misaki).
import re, sys, types
letters = types.ModuleType('regex')
letters.__dict__.update({k: v for k, v in vars(re).items() if not k.startswith('__')})


def simple(p, flags=0):
    """English letters are enough for us. A pattern of a part that we never use matches nothing."""
    if isinstance(p, str):
        for a, b in ((r'\p{Lu}', 'A-Z'), (r'\p{Ll}', 'a-z'), (r'\p{L}', 'A-Za-z'), (r'\X', '.')):
            p = p.replace(a, b)
    try:
        return re.compile(p, flags)
    except re.error:
        return re.compile('(?!)')


letters.compile = simple
sys.modules['regex'] = letters
sys.modules['spacy'] = types.ModuleType('spacy')
import torch
from types import SimpleNamespace
from misaki.en import Lexicon
from misaki.espeak import EspeakFallback
from kokoro import KModel
from huggingface_hub import hf_hub_download

REPO = 'hexgrad/Kokoro-82M'
VOWELS = set('AIOQWYaiuæɑɒɔəɛɜɪʊʌᵻ')
SOUNDS = set('AIOQWYaiubdfhjklmnpstvwzæðŋɑɒɔəɛɜɡɪɹɾʃʊʌʒʤʧθᵊᵻ')
NAMES = {'A': 'ˈA'}  # the letter a, not the article
# word -> phonemes, for words that sound wrong
OWN = {'converse': 'kˈɑnvɜɹs', "cavalieri's": 'kˌævəljˈɛɹiz', 'non': 'nˌɑn', 'antiderivative': 'ˌæntidəɹˈɪvəɾɪv', 'antiderivatives': 'ˌæntidəɹˈɪvəɾɪvz', 'arcsine': 'ˈɑɹksˌIn', 'arccosine': 'ˌɑɹkkˈOsˌIn', 'arctangent': 'ˌɑɹktˈænʤənt'}
model, unknown = None, set()


class Reader:
    def __init__(self, british=False):
        self.lex, self.fallback = Lexicon(british), EspeakFallback(british)

    def word(self, w, ctx):
        if w.lower() in OWN:
            return OWN[w.lower()]
        ps, _ = self.lex.get_word(w, 'X', None, ctx)
        if ps is None:
            unknown.add(w)
            ps, _ = self.fallback(SimpleNamespace(text=w))
        return ps

    def __call__(self, text):
        """Text to phonemes. The name of a letter is written as {A}."""
        parts = re.findall(r"\{[A-Z]\}|\d+(?:\.\d+)?|[A-Za-z]+(?:'[a-z]+)?|[.,!?;:]|\S", re.sub(r'[()]', ',', text.replace('’', "'").replace('"', '')).replace('-', ' '))
        out, vowel = [], None
        for p in reversed(parts):  # the next sound changes "the", "to" and "a"
            ctx = SimpleNamespace(future_vowel=vowel, future_to=False)
            if re.fullmatch(r'[.,!?;:]', p):
                out.append(p)
                vowel = None if p in '.!?' else vowel
                continue
            if p[0] == '{':
                ps = NAMES.get(p[1]) or self.lex.golds[p[1]]
            elif p[0].isdigit():
                ps = self.lex.get_number(p, None, True, '')[0]
            elif p in ('a', 'A'):
                ps = 'ɐ'
            elif p in ('in', 'In'):
                ps = 'ɪn' if vowel is not None else 'ˈɪn'
            elif p[0].isalpha():
                ps = self.word(p, ctx)
            else:
                unknown.add(p)
                continue
            out.append(ps)
            first = next((c for c in ps if c in SOUNDS), None)
            vowel = first in VOWELS if first else vowel
        return re.sub(r',+(?=[.,!?;:])', '', re.sub(r' ([.,!?;:])', r'\1', ' '.join(reversed(out)))).strip(', ')


def load():
    global model
    model = KModel(repo_id=REPO).to('cpu').eval()


def voice(name):
    return torch.load(hf_hub_download(repo_id=REPO, filename=f'voices/{name}.pt'), weights_only=True)


def sound(ps, pack, speed=0.95):
    with torch.no_grad():
        return model(ps, pack[len(ps) - 1], speed).numpy()
