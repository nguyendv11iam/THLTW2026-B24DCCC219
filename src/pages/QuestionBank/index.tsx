import { Button, Card, Input, InputNumber, List, Modal, Popconfirm, Select, Space, Tabs, message } from 'antd';
import { useEffect, useState } from 'react';

const { TabPane } = Tabs;
const difficulties = ['Dễ', 'Trung bình', 'Khó', 'Rất khó'] as const;

type Difficulty = (typeof difficulties)[number];

type Block = { id: number; name: string };

type Subject = { id: number; code: string; name: string; credits: number };

type Question = {
	id: number;
	code: string;
	subjectId: number;
	blockId: number;
	difficulty: Difficulty;
	content: string;
};

type Requirement = { id: number; blockId: number; difficulty: Difficulty; count: number };

type Structure = { id: number; name: string; subjectId: number; requirements: Requirement[] };

type Exam = {
	id: number;
	name: string;
	subjectId: number;
	structureId: number;
	questionIds: number[];
	createdAt: string;
};

type Data = {
	blocks: Block[];
	subjects: Subject[];
	questions: Question[];
	structures: Structure[];
	exams: Exam[];
};

const STORAGE_KEY = 'question_bank_data_v1';
const empty: Data = { blocks: [], subjects: [], questions: [], structures: [], exams: [] };

const readStorage = (): Data => {
	if (typeof window === 'undefined') return empty;
	try {
		const raw = window.localStorage.getItem(STORAGE_KEY);
		if (!raw) return empty;
		const parsed = JSON.parse(raw) as Partial<Data>;
		return {
			blocks: Array.isArray(parsed.blocks) ? parsed.blocks : [],
			subjects: Array.isArray(parsed.subjects) ? parsed.subjects : [],
			questions: Array.isArray(parsed.questions) ? parsed.questions : [],
			structures: Array.isArray(parsed.structures) ? parsed.structures : [],
			exams: Array.isArray(parsed.exams) ? parsed.exams : [],
		};
	} catch {
		message.warning('Không đọc được dữ liệu, tạo mới');
		return empty;
	}
};

const nextId = (items: { id: number }[]) => (items.length ? Math.max(...items.map((i) => i.id)) + 1 : 1);
const today = () => new Date().toISOString().slice(0, 10);

const QuestionBank = () => {
	const [data, setData] = useState<Data>(() => readStorage());
	const { blocks, subjects, questions, structures, exams } = data;

	const [requirements, setRequirements] = useState<Requirement[]>([]);
	const [examDetail, setExamDetail] = useState<Exam | null>(null);

	const [blockName, setBlockName] = useState('');
	const [subjectForm, setSubjectForm] = useState({ code: '', name: '', credits: 3 });
	const [questionForm, setQuestionForm] = useState<{ code: string; subjectId?: number; blockId?: number; difficulty: Difficulty; content: string }>(
		{ code: '', subjectId: undefined, blockId: undefined, difficulty: 'Dễ', content: '' },
	);
	const [structureForm, setStructureForm] = useState<{ name: string; subjectId?: number }>({ name: '', subjectId: undefined });
	const [requirementForm, setRequirementForm] = useState<{ blockId?: number; difficulty: Difficulty; count: number }>({
		blockId: undefined,
		difficulty: 'Dễ',
		count: 1,
	});
	const [examForm, setExamForm] = useState<{ name: string; structureId?: number }>({ name: '', structureId: undefined });

	const [filterSubject, setFilterSubject] = useState<number | 'all'>('all');
	const [filterBlock, setFilterBlock] = useState<number | 'all'>('all');
	const [filterDifficulty, setFilterDifficulty] = useState<Difficulty | 'all'>('all');
	const [filterKeyword, setFilterKeyword] = useState('');

	useEffect(() => {
		if (typeof window === 'undefined') return;
		window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
	}, [data]);

	const update = <K extends keyof Data>(key: K, value: Data[K]) => {
		setData((prev) => ({ ...prev, [key]: value }));
	};

	const blockNameById = (id: number) => blocks.find((b) => b.id === id)?.name || '--';
	const subjectNameById = (id: number) => subjects.find((s) => s.id === id)?.name || '--';

	const filteredQuestions = questions.filter((q) => {
		const keyword = filterKeyword.trim().toLowerCase();
		const okSubject = filterSubject === 'all' || q.subjectId === filterSubject;
		const okBlock = filterBlock === 'all' || q.blockId === filterBlock;
		const okLevel = filterDifficulty === 'all' || q.difficulty === filterDifficulty;
		const okKey = !keyword || q.code.toLowerCase().includes(keyword) || q.content.toLowerCase().includes(keyword);
		return okSubject && okBlock && okLevel && okKey;
	});

	const addBlock = () => {
		const value = blockName.trim();
		if (!value) {
			message.warning('Nhập tên khối');
			return;
		}
		if (blocks.some((b) => b.name.toLowerCase() === value.toLowerCase())) {
			message.warning('Khối đã tồn tại');
			return;
		}
		update('blocks', [...blocks, { id: nextId(blocks), name: value }]);
		setBlockName('');
	};

	const addSubject = () => {
		const code = subjectForm.code.trim();
		const name = subjectForm.name.trim();
		if (!code || !name) {
			message.warning('Nhập đủ thông tin môn');
			return;
		}
		if (subjects.some((s) => s.code.toLowerCase() === code.toLowerCase())) {
			message.warning('Mã môn đã tồn tại');
			return;
		}
		update('subjects', [...subjects, { id: nextId(subjects), code, name, credits: subjectForm.credits }]);
		setSubjectForm({ code: '', name: '', credits: 3 });
	};

	const addQuestion = () => {
		const code = questionForm.code.trim();
		const content = questionForm.content.trim();
		const subjectId = questionForm.subjectId;
		const blockId = questionForm.blockId;
		if (!code || !content || !subjectId || !blockId) {
			message.warning('Nhập đủ thông tin câu hỏi');
			return;
		}
		if (questions.some((q) => q.code.toLowerCase() === code.toLowerCase())) {
			message.warning('Mã câu hỏi đã tồn tại');
			return;
		}
		update('questions', [
			{ id: nextId(questions), code, content, subjectId, blockId, difficulty: questionForm.difficulty },
			...questions,
		]);
		setQuestionForm({ code: '', subjectId: undefined, blockId: undefined, difficulty: 'Dễ', content: '' });
	};

	const addRequirement = () => {
		const blockId = requirementForm.blockId;
		if (!blockId) {
			message.warning('Chọn khối');
			return;
		}
		setRequirements([
			...requirements,
			{ id: nextId(requirements), blockId, difficulty: requirementForm.difficulty, count: requirementForm.count },
		]);
		setRequirementForm({ blockId: undefined, difficulty: 'Dễ', count: 1 });
	};

	const saveStructure = () => {
		const name = structureForm.name.trim();
		const subjectId = structureForm.subjectId;
		if (!name || !subjectId) {
			message.warning('Nhập cấu trúc');
			return;
		}
		if (!requirements.length) {
			message.warning('Cần thêm yêu cầu');
			return;
		}
		update('structures', [
			{ id: nextId(structures), name, subjectId, requirements },
			...structures,
		]);
		setRequirements([]);
		setStructureForm({ name: '', subjectId: undefined });
	};

	const createExam = () => {
		const name = examForm.name.trim();
		const structureId = examForm.structureId;
		if (!name || !structureId) {
			message.warning('Nhập đề và cấu trúc');
			return;
		}
		const structure = structures.find((s) => s.id === structureId);
		if (!structure) {
			message.error('Không tìm thấy cấu trúc');
			return;
		}
		const picked: number[] = [];
		for (const req of structure.requirements) {
			const pool = questions.filter(
				(q) =>
					q.subjectId === structure.subjectId &&
					q.blockId === req.blockId &&
					q.difficulty === req.difficulty &&
					!picked.includes(q.id),
			);
			if (pool.length < req.count) {
				message.error('Không đủ câu hỏi phù hợp');
				return;
			}
			picked.push(...pool.slice(0, req.count).map((q) => q.id));
		}
		update('exams', [
			{ id: nextId(exams), name, subjectId: structure.subjectId, structureId: structure.id, questionIds: picked, createdAt: today() },
			...exams,
		]);
		setExamForm({ name: '', structureId: undefined });
	};

	const examQuestions = examDetail
		? examDetail.questionIds.map((id) => questions.find((q) => q.id === id)).filter(Boolean)
		: [];

	return (
		<Card>
			<Tabs defaultActiveKey="blocks">
				<TabPane tab="Khối kiến thức" key="blocks">
					<Space direction="vertical" style={{ width: '100%' }}>
						<Space wrap>
							<Input placeholder="Tên khối" value={blockName} onChange={(e) => setBlockName(e.target.value)} />
							<Button type="primary" onClick={addBlock}>Thêm</Button>
						</Space>
						<List
							bordered
							dataSource={blocks}
							renderItem={(b) => (
								<List.Item actions={[<Popconfirm title="Xóa khối này?" onConfirm={() => update('blocks', blocks.filter((x) => x.id !== b.id))}><a>Xóa</a></Popconfirm>]}>
									{b.id}. {b.name}
								</List.Item>
							)}
						/>
					</Space>
				</TabPane>

				<TabPane tab="Môn học" key="subjects">
					<Space direction="vertical" style={{ width: '100%' }}>
						<Space wrap>
							<Input placeholder="Mã môn" value={subjectForm.code} onChange={(e) => setSubjectForm({ ...subjectForm, code: e.target.value })} />
							<Input placeholder="Tên môn" value={subjectForm.name} onChange={(e) => setSubjectForm({ ...subjectForm, name: e.target.value })} />
							<InputNumber min={1} value={subjectForm.credits} onChange={(v) => setSubjectForm({ ...subjectForm, credits: Number(v) || 1 })} />
							<Button type="primary" onClick={addSubject}>Thêm</Button>
						</Space>
						<List
							bordered
							dataSource={subjects}
							renderItem={(s) => (
								<List.Item actions={[<Popconfirm title="Xóa môn này?" onConfirm={() => update('subjects', subjects.filter((x) => x.id !== s.id))}><a>Xóa</a></Popconfirm>]}>
									{s.code} - {s.name} ({s.credits} tín chỉ)
								</List.Item>
							)}
						/>
					</Space>
				</TabPane>

				<TabPane tab="Câu hỏi" key="questions">
					<Space direction="vertical" style={{ width: '100%' }}>
						<Space wrap>
							<Input placeholder="Mã" value={questionForm.code} onChange={(e) => setQuestionForm({ ...questionForm, code: e.target.value })} />
							<Select placeholder="Môn" value={questionForm.subjectId} onChange={(v) => setQuestionForm({ ...questionForm, subjectId: v })} style={{ width: 160 }} options={subjects.map((s) => ({ value: s.id, label: s.name }))} />
							<Select placeholder="Khối" value={questionForm.blockId} onChange={(v) => setQuestionForm({ ...questionForm, blockId: v })} style={{ width: 160 }} options={blocks.map((b) => ({ value: b.id, label: b.name }))} />
							<Select placeholder="Mức độ" value={questionForm.difficulty} onChange={(v) => setQuestionForm({ ...questionForm, difficulty: v })} style={{ width: 150 }} options={difficulties.map((d) => ({ value: d }))} />
							<Button type="primary" onClick={addQuestion}>Thêm</Button>
						</Space>
						<Input.TextArea rows={2} placeholder="Nội dung" value={questionForm.content} onChange={(e) => setQuestionForm({ ...questionForm, content: e.target.value })} />

						<Space wrap>
							<Input placeholder="Từ khóa" value={filterKeyword} onChange={(e) => setFilterKeyword(e.target.value)} />
							<Select value={filterSubject} onChange={setFilterSubject} style={{ width: 150 }} options={[{ value: 'all', label: 'Tất cả môn' }, ...subjects.map((s) => ({ value: s.id, label: s.name }))]} />
							<Select value={filterBlock} onChange={setFilterBlock} style={{ width: 150 }} options={[{ value: 'all', label: 'Tất cả khối' }, ...blocks.map((b) => ({ value: b.id, label: b.name }))]} />
							<Select value={filterDifficulty} onChange={setFilterDifficulty} style={{ width: 150 }} options={[{ value: 'all', label: 'Tất cả mức' }, ...difficulties.map((d) => ({ value: d, label: d }))]} />
						</Space>

						<List
							bordered
							dataSource={filteredQuestions}
							renderItem={(q) => (
								<List.Item actions={[<Popconfirm title="Xóa câu hỏi này?" onConfirm={() => update('questions', questions.filter((x) => x.id !== q.id))}><a>Xóa</a></Popconfirm>]}>
									<div>
										<b>{q.code}</b> - {subjectNameById(q.subjectId)} - {blockNameById(q.blockId)} - {q.difficulty}
										<div>{q.content}</div>
									</div>
								</List.Item>
							)}
						/>
					</Space>
				</TabPane>

				<TabPane tab="Cấu trúc đề" key="structures">
					<Space direction="vertical" style={{ width: '100%' }}>
						<Space wrap>
							<Input placeholder="Tên cấu trúc" value={structureForm.name} onChange={(e) => setStructureForm({ ...structureForm, name: e.target.value })} />
							<Select placeholder="Môn" value={structureForm.subjectId} onChange={(v) => setStructureForm({ ...structureForm, subjectId: v })} style={{ width: 200 }} options={subjects.map((s) => ({ value: s.id, label: s.name }))} />
							<Button type="primary" onClick={saveStructure}>Lưu cấu trúc</Button>
						</Space>

						<Space wrap>
							<Select placeholder="Khối" value={requirementForm.blockId} onChange={(v) => setRequirementForm({ ...requirementForm, blockId: v })} style={{ width: 160 }} options={blocks.map((b) => ({ value: b.id, label: b.name }))} />
							<Select placeholder="Mức độ" value={requirementForm.difficulty} onChange={(v) => setRequirementForm({ ...requirementForm, difficulty: v })} style={{ width: 150 }} options={difficulties.map((d) => ({ value: d }))} />
							<InputNumber min={1} value={requirementForm.count} onChange={(v) => setRequirementForm({ ...requirementForm, count: Number(v) || 1 })} />
							<Button onClick={addRequirement}>Thêm yêu cầu</Button>
						</Space>

						<List
							bordered
							size="small"
							dataSource={requirements}
							renderItem={(r) => (
								<List.Item actions={[<a onClick={() => setRequirements(requirements.filter((x) => x.id !== r.id))}>Xóa</a>]}>
									{blockNameById(r.blockId)} - {r.difficulty} - {r.count} câu
								</List.Item>
							)}
						/>

						<List
							bordered
							dataSource={structures}
							renderItem={(s) => (
								<List.Item actions={[<Popconfirm title="Xóa cấu trúc này?" onConfirm={() => update('structures', structures.filter((x) => x.id !== s.id))}><a>Xóa</a></Popconfirm>]}> 
									<b>{s.name}</b> - {subjectNameById(s.subjectId)} ({s.requirements.length} yêu cầu)
								</List.Item>
							)}
						/>
					</Space>
				</TabPane>

				<TabPane tab="Đề thi" key="exams">
					<Space direction="vertical" style={{ width: '100%' }}>
						<Space wrap>
							<Input placeholder="Tên đề" value={examForm.name} onChange={(e) => setExamForm({ ...examForm, name: e.target.value })} />
							<Select placeholder="Cấu trúc" value={examForm.structureId} onChange={(v) => setExamForm({ ...examForm, structureId: v })} style={{ width: 240 }} options={structures.map((s) => ({ value: s.id, label: `${s.name} - ${subjectNameById(s.subjectId)}` }))} />
							<Button type="primary" onClick={createExam}>Tạo đề</Button>
						</Space>

						<List
							bordered
							dataSource={exams}
							renderItem={(e) => (
								<List.Item
									actions={[
										<a onClick={() => setExamDetail(e)}>Xem</a>,
										<Popconfirm title="Xóa đề này?" onConfirm={() => update('exams', exams.filter((x) => x.id !== e.id))}><a>Xóa</a></Popconfirm>,
									]}
								>
									<b>{e.name}</b> - {subjectNameById(e.subjectId)} - {e.createdAt} ({e.questionIds.length} câu)
								</List.Item>
							)}
						/>
					</Space>
				</TabPane>
			</Tabs>

			<Modal visible={!!examDetail} title="Chi tiết đề" onCancel={() => setExamDetail(null)} footer={null}>
				{examDetail && (
					<div>
						<div>
							<b>Tên đề:</b> {examDetail.name}
						</div>
						<div>
							<b>Môn:</b> {subjectNameById(examDetail.subjectId)}
						</div>
						<div>
							<b>Ngày tạo:</b> {examDetail.createdAt}
						</div>
						<div style={{ marginTop: 8 }}>
							<b>Danh sách câu hỏi:</b>
							<ol style={{ paddingLeft: 18 }}>
								{examQuestions.map((q) => (
									<li key={q?.id}>{q?.code} - {q?.content}</li>
								))}
							</ol>
						</div>
					</div>
				)}
			</Modal>
		</Card>
	);
};

export default QuestionBank;
